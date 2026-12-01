#!/usr/bin/perl
# Serves a local copy of the class screen without Node, with the Perl every Mac has.
# "Open Tainan Squeeze (Mac).command" runs it when Node isn't installed; by hand:
#
#   perl server/serve.pl            then open http://localhost:8080
#   perl server/serve.pl --open     and open it in the default browser
#
# The same as serve.mjs: static files, /api/state from the copied list of groups, read-only.
# Each connection is served by its own process, so a browser's idle spare connections never
# hold the others up.
use strict;
use warnings;
use IO::Socket::INET;
use File::Basename qw(dirname);
use File::Spec;
use Cwd qw(abs_path);

my $root = abs_path(File::Spec->catdir(dirname(abs_path($0)), '..'));
my $open = grep { $_ eq '--open' } @ARGV;
my ($first) = grep { /^\d+$/ } @ARGV;
$first ||= $ENV{PORT} || 8080;

my %types = (
  html => 'text/html; charset=utf-8', js => 'text/javascript; charset=utf-8', mjs => 'text/javascript; charset=utf-8',
  css => 'text/css; charset=utf-8', json => 'application/json', wasm => 'application/wasm',
  svg => 'image/svg+xml', png => 'image/png', jpg => 'image/jpeg', woff2 => 'font/woff2', woff => 'font/woff',
  ttf => 'font/ttf', txt => 'text/plain; charset=utf-8', '3dm' => 'application/octet-stream',
);

my ($server, $port);
for my $p ($first .. $first + 19) {
  $server = IO::Socket::INET->new(LocalAddr => '127.0.0.1', LocalPort => $p, Listen => 64, ReuseAddr => 1, Proto => 'tcp');
  if ($server) { $port = $p; last; }
}
die "Could not start the server: no free port from $first to " . ($first + 19) . "\n" unless $server;

my $url = "http://localhost:$port/";
print "Tainan Squeeze (local copy) is at $url\n";
print "Keep this window open while you use it; close it (or press Ctrl+C) to stop.\n";
if ($open) {
  my $cmd = $^O eq 'darwin' ? 'open' : 'xdg-open';
  system("$cmd '$url' >/dev/null 2>&1 &");
}

$SIG{CHLD} = 'IGNORE';   # finished connection processes go away by themselves
$SIG{PIPE} = 'IGNORE';   # a browser that hangs up mid-file only ends that connection

while (1) {
  my $client = $server->accept or next;
  my $pid = fork;
  if (!defined $pid) { close $client; next; }
  if ($pid) { close $client; next; }
  close $server;
  eval { handle($client) };
  close $client;
  exit 0;
}

sub reply {
  my ($c, $status, $type, $body, $head) = @_;
  print $c "HTTP/1.1 $status\r\nContent-Type: $type\r\nContent-Length: " . length($body)
    . "\r\nCache-Control: no-store\r\nConnection: close\r\n\r\n";
  print $c $body unless $head;
}

sub handle {
  my ($c) = @_;
  binmode $c;
  local $SIG{ALRM} = sub { die "timeout\n" };
  alarm 30;                                   # a connection the browser never uses
  my $line = <$c>;
  return unless defined $line;
  while (my $h = <$c>) { last if $h =~ /^\r?\n$/; }
  alarm 0;
  my ($method, $target) = $line =~ /^(\S+)\s+(\S+)/ or return;
  my $head = $method eq 'HEAD';
  (my $path = $target) =~ s/[?#].*//;
  $path =~ s/%([0-9A-Fa-f]{2})/chr(hex($1))/ge;

  if ($path =~ m{^/api/} && $path ne '/api/state') {
    return reply($c, '403 Forbidden', 'application/json',
      '{"error":"This is a read-only local copy: publish and manage on the live site."}', $head);
  }
  return reply($c, '405 Method Not Allowed', 'text/plain', 'Read-only copy', 0) unless $method eq 'GET' || $head;
  $path = '/index.html' if $path eq '/';
  return reply($c, '403 Forbidden', 'text/plain', 'Forbidden', $head) if $path =~ m{(^|/)\.\.(/|$)} || $path =~ /\0/;

  my $file = $root . $path;
  return reply($c, '404 Not Found', 'text/plain', 'Not found', $head) unless -f $file;
  my ($ext) = $file =~ /\.([^.\/]+)$/;
  my $type = $path eq '/api/state' ? 'application/json' : ($types{lc($ext // '')} // 'application/octet-stream');
  open(my $fh, '<:raw', $file) or return reply($c, '404 Not Found', 'text/plain', 'Not found', $head);
  my $size = -s $fh;
  print $c "HTTP/1.1 200 OK\r\nContent-Type: $type\r\nContent-Length: $size\r\nCache-Control: no-store\r\nConnection: close\r\n\r\n";
  unless ($head) {
    my $buf;
    while (read($fh, $buf, 65536)) { print $c $buf or last; }
  }
  close $fh;
}
