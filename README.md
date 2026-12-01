# Tainan Squeeze

Each group designs one piece (a cube) in Rhino and presses **Publish**. The class screen picks up new models by itself within about a minute, or straight away when you press **Update**, and has four views; the pieces glide between them:

- **One by one**: one group's piece on its own; step through the groups with ‹ › or the arrow keys
- **Matrix**: every group's piece side by side in a grid, each with its label on top, with empty spots for groups that haven't published
- **Combined**: all pieces together at their real Rhino coordinates (e.g. eight cubes forming one 2×2×2 cube); the **Separation** slider pushes every piece away from the centre, with its label on top once they're apart
- **Interfaces**: a group's cube with the cubes it touches, pulled apart, with each shared face drawn in the gap; click a face to see in 2D where the cubes touch and where their voids connect, with the areas (**Copy image** copies the face's panel, to paste them one by one; **Save all** saves every face's panel as a PNG, in a .zip)

Every publish is kept, so the **timeline** can step back through the session, version by version, or replay it; in One by one it shows, steps through and replays only that cube's updates. Its **Step** setting makes ▶ and ‹ › go by each update or by a fixed time (5 min to 1 day: one step a second, so quiet spells show as time passing), and **Frames** exports the span it shows (Day or All time) as a series of PNGs, one per step, as the view is now: as on screen, 1920 × 1080 or 3840 × 2160, with the date and time on each, and the interface if you like. Chrome and Edge write them into a new folder in the one you pick; other browsers save a .zip of that folder. **Sun** (S) lights the model with the real sun for any date and time in Tainan, with long shadows, the sun's path and a compass; **Sun exposure** (E) colours every surface by how much direct sun it gets over a day or a year; **Rain** (D) shows where rain falls and how it runs over the stone, drips and pools; **Wind** (V) simulates the air flowing round and through the cubes, from the NE by default. The **Views** menu has set views: the perspective overview, axonometrics (isometric) from the four corners and the four elevations, straight on; the axons and elevations are parallel views (a 2° lens from far off), and orbiting by hand carries on from them. **Copy as image** (K) puts the view on the clipboard as a PNG and **Save as image** (Shift+K) saves it as a file; **Include the interface** (remembered in this browser) draws the panels, buttons and labels into the image too. In One by one the image gets a strip underneath naming the cube, its version and the date and time it was published. **City** (B) sets the cubes in a Tainan street, very loosely: a panorama painted in the browser (hazy subtropical sky, low-rise shophouses with arcades, grilled balconies, rooftop water tanks and tin sheds, vertical shop signs, a temple roof, palms, banyans and overhead wires) and concrete paving underfoot. It's only a backdrop: the sun, shadows, exposure, rain and wind ignore it. `?city=1` starts with it on. **Animals** (A) brings the structure to life with chibi Taiwanese wildlife; **Wildlife** (W) fills the voids with the real residents of Tainan's stone: lizards, a night heron, white-eyes, butterflies, bats, a squirrel and carpenter bees. **Plants** (O) grows Tainan's wall plants in the crevices where soil can gather: ladder brake and maidenhair ferns, banyan seedlings, Spanish needles, hairy purslane, artillery plant, wood sorrel and moss.

```
Rhino (each group)                 Vercel                          Class screen (browser)
WorkshopPublish.py  ── .3dm ──▶  /api/publish ──▶ Blob storage ◀── index.html polls /api/state
                                                                   every 5 s, loads changed groups
Grasshopper (optional) ◀────────  /api/state  (WorkshopPull.py pulls every group into Rhino)
```

## What's in here

| Path | What it is |
|---|---|
| `public/index.html` | The class-screen viewer: One by one, Matrix, Combined and Interfaces views, plus a status chip per group |
| `api/publish.js` | Receives uploads from Rhino (and lets you remove a group or clear everything) |
| `api/state.js` | Tells viewers which groups have published and where their files are |
| `lib/manifest.js` | Shared storage logic |
| `rhino/WorkshopPublish.py` | The Publish button for students (Rhino 7 and 8, Windows and Mac) |
| `grasshopper/WorkshopPush.py` | The same from Grasshopper: a script component that pushes geometry straight to the screen |
| `grasshopper/WorkshopPull.py` | Optional: a script component that pulls every group's latest piece into Grasshopper, in the group colours |
| `tools/make-local-copy.mjs` | Makes a local copy of the class screen that works with no internet (see *A local copy*) |
| `tools/local-copy/` | What goes into every local copy: the double-click launchers for Windows and Mac and the small servers they run |

## Set up (once, about 10 minutes)

1. **Push this folder to your GitHub repository.**
2. **Import it in Vercel.** Add New → Project → pick the repo. Leave Framework Preset on *Other* and deploy. You'll get a URL like `https://your-project.vercel.app`.
3. **Add Blob storage.** In the project: Storage → Create → Blob → set access to **Public** → connect it to the project (all environments).
4. **Set the passcode.** Settings → Environment Variables → add `WORKSHOP_KEY` with any passcode you like (e.g. `blocks-2026`).
5. **Redeploy** (Deployments → ⋯ → Redeploy) so the new storage and passcode are picked up.
6. **Open your URL.** You should see the view switcher, eight empty group chips and "No groups yet."
7. **Edit the Rhino scripts.** At the top of `rhino/WorkshopPublish.py` (and `grasshopper/WorkshopPush.py` / `WorkshopPull.py` if you use them), set:
   ```python
   SERVER_URL = "https://your-project.vercel.app"
   WORKSHOP_KEY = "blocks-2026"      # publish script only
   ```

## Before the workshop

- **Template file:** give every group the same .3dm with each group's cube already at its place in the combined shape (real coordinates), so the **Combined** view assembles itself without anyone moving anything. The viewer centres each group's piece on its own plate, so position only matters for Combined.
- **Group numbers:** the publish script asks each group for its number (Group 1 … 8) and uploads under that number, so it matches the chip with the same number on the screen. For more or fewer groups, change `GROUPS` at the top of `WorkshopPublish.py` and open the screen with `?groups=`.
- **Colours:** by default each group has its own colour: 1 vermilion, 2 marigold, 3 leaf green, 4 jade, 5 blue, 6 violet, 7 rose, 8 earth brown. **C** switches to each object's own colour from Rhino (object colour, or the layer colour if that isn't black) or to a white model.
- **Logos:** put the official logo files in `public/logos/` as `mvrdv.svg` and `ncku.svg` (`.png` works too). Until they're there, the bottom left shows the names as text.
- **Dry run:** publish from two laptops on the classroom Wi-Fi, press **Update** on the screen and check both cubes appear.

## Students: installing the Publish button

1. Save `WorkshopPublish.py` somewhere permanent (e.g. Documents).
2. In Rhino, create a toolbar button or an alias with this macro (use your own path):
   ```
   ! _-RunPythonScript "C:\Users\you\Documents\WorkshopPublish.py"
   ```
   On Mac: `! _-RunPythonScript "/Users/you/Documents/WorkshopPublish.py"`
3. Click it. The first time it asks which group you are (it remembers this in the Rhino file). Then **select your cube**: one object, and only that object is published. Next time, **Enter** publishes the same object again. Click **Group** on the command line to change the number.
4. Optional: click **PublishOnSave** on the command line to turn it **On**. Every Ctrl+S then publishes the object you published last. After restarting Rhino, click the button once to re-arm it.
5. Optional: click **TextDots** on the command line to turn it **On**. The text dots on your cube are then published with it, and show on the screen as labels (Rhino: *Dot* command). A dot counts as on your cube when it sits inside the cube's bounding box or up to 3 cm outside it; dots inside a block you publish count too. Hidden dots and dots on hidden layers stay out. The setting is saved in the file, like the group number.
6. Optional: click **NegativeSpace** on the command line and select the objects that cut your cube's voids (the cutters you used in BooleanDifference: run it with *DeleteInput=No* to keep them). From then on they're published with your cube, meshed, on a layer of their own, and the screen can show them very ghosted (**N**). The choice is saved in the file, so you can hide the cutters afterwards and Enter and PublishOnSave still send them. A cutter with a name (*Properties → Name*) shows it on the screen as a text dot in its centre, together with the negative space. Click **NegativeSpace** again and press Enter without selecting anything to stop.

What gets published: **only the one object you select**, so whatever else is in your file stays out. Your cube therefore has to be one object: join its parts into one polysurface or mesh (Join or BooleanUnion), or make a block of them. Surfaces, polysurfaces, extrusions, SubDs, meshes and blocks work; curves, points and text don't. Locked objects can't be selected, so unlock your cube first. Text dots only go along with the **TextDots** option (see above). Cubes over 4 MB are refused with a message saying so.

## On the screen

Open your Vercel URL and press **P** (or the Fullscreen button) for fullscreen with only the model: every control disappears and the model fills the screen. The keys keep working, so you can switch views while presenting; moving the mouse shows an Exit button, and Esc brings the controls back. Drag to orbit (all the way round, so you can look at the bottom too), scroll to zoom.

In the bottom right, the **Display**, **Environment** and **Manage** menus hold the switches below (each shows its key); **Update** (↻) and **Fullscreen** (⛶) are the two icon buttons next to them.

| Key | Does |
|---|---|
| **1** **2** **3** **4** | One by one / Matrix / Combined / Interfaces |
| **←** **→** | Previous / next group (opens One by one) |
| **[** **]** | Previous / next update on the timeline |
| **S** | Sun on/off |
| **E** | Sun exposure heatmap on/off |
| **D** | Rain on/off |
| **V** | Wind on/off |
| **A** | Animals on/off |
| **W** | Wildlife on/off |
| **O** | Plants in the crevices on/off |
| **K** | Copy the view as an image (to paste anywhere; saved as a PNG file where the clipboard is out of reach) |
| **Shift+K** | Save the view as a PNG file |
| **B** | City: a Tainan street round the model (a painted panorama, and paving underfoot) |
| **I** | Follow an animal: see through its eyes (the one you clicked, or the first in view); Esc comes back out |
| **R** | Slow orbit on/off (dragging pauses it for 20 s; the matrix never orbits) |
| **C** | Colours: group colours / model colours / white model |
| **T** | Rock: show the cubes in stone |
| **X** | Section: cut the model with planes along X, Y and Z |
| **G** | 5 × 5 cm reference grid |
| **Esc** | Stop following an animal, or close the cube's card |
| **L** | Group labels and text dots |
| **N** | Negative space: the objects that cut the voids, very ghosted |
| **F** | Fit the view |
| **P** | Fullscreen with only the model (Esc to come back) |
| **H** | Show or hide the timeline |
| **M** | File viewer: show, hide or delete published versions |
| **U** | Update: load the newest models now (see below) |

**Click a cube** for its card: size, volume, void (share of its bounding box left empty), estimated weight in concrete (2.4 t/m³), surface area, which cubes it touches and over how much area, triangle count and file size, plus buttons for One by one and Interfaces. The card also **downloads the published .3dm files**: this version, all versions of the group (zip), or every group as shown (zip; when you're looking back on the timeline, the versions of that moment). These are the files the Publish button sent, so meshes in metres, not the students' working files. Volume needs a closed model; otherwise the card says so. Clicking empty space or **Esc** closes it.

**Report (PDF)**, on a cube's card and in the Interfaces sheet, makes a multi-page A4 report on that group's cube, to show how the group worked. Every picture is in white display mode with the 5 cm grid: a cover with the cube large in the middle and its key figures; the axonometrics from the four corners; the four elevations; sections every 5 cm across X, Y and Z, one axis to a page; how it developed (up to eight versions spread evenly over its timeline, each above its point on a graph of the share of its box left void); the cube in place among the others (in its colour, the rest white); its interfaces (the cube and its neighbours pulled apart, with every shared face's panel); the environment, always with all the groups together so the cubes shade and shelter one another, the group's cube outlined (sun over a year and on the longest and shortest days, rain, and the wind from the NE and the SW, the two monsoons); and renderings in the city with the wildlife about (no grid, the group in its colour). It is drawn in the browser (with jsPDF from jsDelivr); the rain and wind are simulated to the end for it, so it takes a minute or two, whatever is switched on at the time, and the screen goes back as it was.

**Text dots** that a group published with its cube (the **TextDots** option) float on it like Rhino's own dots: dark tags (in the dot's own colour with model colours), always on top and the same size on screen in every view. They move with the cube, are cut away by a section, and **L** hides them together with the group labels.

**Negative space** (N, in the Display menu) shows the objects a group published as its negative space (the **NegativeSpace** option): the shapes that cut the cube's voids, very ghosted, where they were in Rhino. Every separate void (each connected piece, also when one object holds several) has its own colour, with edges in a darker shade of it; the colours look random but are the same on every screen and every reload, and steer clear of the group's own colour. Objects that had a name in Rhino show it as a text dot in their centre, in a pale tint of their void's colour; these names show with the labels (**L**), also while the negative space itself is hidden, and with the negative space (**N**). In **One by one**, the card lists every void of the group: its colour, name (or *Void 1*, *Void 2*, …), size and volume (closed shapes only). They're never part of the cube: size, volume, voids, interfaces, sections, the grid and clicking only count the cube itself. Off when the page opens (`?negative=1` starts with it on).

Clicking a group chip at the bottom left opens that group in One by one with its card. Each chip shows when the group last published; a dot marks the ones published in the last 90 seconds.

**Section** (X) cuts the model with up to three planes, one along each axis. Tick X, Y or Z, slide the plane through the model (its position is a share of what's on screen, so it works in every view), and ⇄ keeps the other side. A plane that's switched on removes the side the camera is on, so the cut faces you. Where a plane cuts through material it shows a flat, solid grey section (stencil-buffer caps), and voids show as openings in it. Planes sit half a millimetre inside the part that's kept, so a cut exactly on the joint between two touching cubes is clean. Thin red lines mark the planes, and clicking skips what's cut away.

**Grid** (G) draws 5 × 5 cm squares in the template's own coordinates, so a 450 mm cube shows 9 × 9 squares and the lines run on from one cube to the next. They appear on every surface of the cubes (in every view, moving with each cube, also over the rock texture), on the ground around the model (lined up with the selected cube), on the section cuts, and in the 2D interface drawings. Where the squares would get too small to read they fade out.

**Rock** (T) shows the cubes as coarse, 3D-printed sand-stone: rounded grains of about 4 and 2 mm with relief that catches the light (bump mapping), soft lumps and faint horizontal print layers every 6 mm. It's generated in the browser (no image files, about half a second the first time), is fixed to each cube, and fades to plain colour in the distance rather than shimmering. Edge lines are hidden while it's on. Every cube is the same plain pinkish-grey stone, without group or model colours, whatever the colour mode (**C**); the group chips and labels keep their colours so you can still tell the groups apart.

The address keeps the current view, so you can bookmark one: `…/#matrix`, `…/#combined`, `…/#single-3`, `…/#interfaces-3`. Old `…/#exploded` links open Combined pulled apart (1×).

**Timeline.** The bar above the group chips has a row for every group and a dot, in the group's colour, for every publish. **Day** shows one day at a time (‹ › next to the date move between days that have updates); **All time** shows the whole session. Click or drag on the chart to go back to that moment: the red line marks it, later updates fade, and a ring marks the version each group is showing. Or use ‹ › or **[** **]**, or press ▶ to replay one update per second (in Day, that day's updates). Everything follows the point in time you pick, the interface drawings included; the status line says you're looking back. **● Live** returns to the newest version of every group. It starts hidden: **H** (or the Timeline button) opens it and × hides it again; the browser remembers which. The server keeps the last 100 versions per group.

**Sun.** Date and time sliders set the sun for Tainan (latitude 22.99°, longitude 120.21°, UTC+8); ▶ plays the day from 5:00 to 19:30. The model's +Y is taken as north. The orange arc is the sun's path that day, the grey ring the horizon.

**Sun exposure.** A heatmap of the direct sunlight every surface receives, with the shadows the cubes cast on each other and into their own voids. **Day** sums the selected date (the same date as Sun) from sunrise to sunset in 64 steps; **Year** gives the average day over the year (9 moments on each of 7 dates, the solstices and the months between). **Sun hours** counts the time in direct sun; **Energy** adds up the direct beam in kWh/m², through a clear sky (Meinel's air-mass model) and by the angle it strikes the surface at. The colour runs from pale (no direct sun) to deep orange (the most possible: sun all day, or the best-facing surface), with the scale in the panel. Diffuse sky light and clouds aren't counted. It follows the view: in Combined the cubes shade each other, in One by one a cube stands alone. The shading is done on the graphics card from a depth map of the cubes seen from every sun position, redrawn when the cubes move or the date changes. `?exposure=1` starts with it on (`&period=year`, `&measure=energy`).

**Rain.** Where the water goes. Thousands of drops fall on the cubes, straight down or slanted by a wind from the north, east, south or west (5–60° off vertical), and each is followed over the stone: it runs downhill along the surface, down walls and round edges, spreads off flats until it finds an edge or a hole, drips off where the surface turns into an overhang (and lands on whatever is below, in another cube too), and stops where it pools in a hollow. Every surface is coloured by how much water passes over it compared with open flat ground (a log scale from dry to 20× and more): pale is sheltered, dark blue a channel or a pool that collects the runoff of a larger area. A few hundred of the drops are replayed as blue dots so you can watch the water move (**Drops**). The cubes on show are voxelised together where they stand (about 1 cm cells), so flush joints are flat and water runs on from one cube into the next; the simulation runs a few milliseconds a frame, so the map fills in over a few seconds, and starts over when the cubes settle in a new view. It's a model of runoff paths, not of amounts: no absorption, evaporation, splash or surface tension. Sun exposure and Rain are one heatmap at a time. `?rain=1` starts with it on (`&wind=S&slant=30`).

**Wind.** How the air moves round and through the cubes, from Tainan's prevailing north-east by default (the winter monsoon; pick SW for the summer one, or any of the eight directions). It's a lattice-Boltzmann simulation (D3Q19, with a Smagorinsky eddy viscosity for stability) on a voxel grid of the cubes on show and the ground: about 1.8 cm cells for one cube, 3.5 cm for the 2×2×2, coarser for the Matrix (the grid is held to about 300,000 cells). The domain reaches 0.6× the model's height upwind and to the sides, 1.5× downwind and 0.9× above; the open wind comes in at its faces. It runs in a background worker for about one and a half passes of the air through the domain (some seconds to a minute, depending on the computer), the picture updating as it goes, and starts over when the cubes settle in a new view or the direction changes. The cubes are coloured by the wind speed just off each surface, averaged over the second half of the run, against the open wind: dark blue still, grey the same as the open wind, red up to twice as fast (where the air squeezes through a void or round a windward edge). Thin grey **Trails** drift with the flow, slowed right down so you can follow them. It's a coarse model at a low Reynolds number: read it for the pattern (which faces and voids are exposed, which are sheltered, where the air speeds up), not for exact numbers. One heatmap at a time with Sun exposure and Rain. `?airflow=1` starts with it on (`&from=SW`).

**Animals.** Eight little residents: Formosan black bears, leopard cats (石虎), a Formosan rock macaque, a pangolin and Taiwan blue magpies. They find places to stand on the cubes (tops, and cave floors with enough headroom), hop between them, fly and perch (the magpies), turn round to look at you, and now and then say something. They ride along when the cubes move between views and move house when a cube is covered, hidden or replaced by a new version. Click one and it jumps and tells you its name. `?animals=1` starts with them on.

**Wildlife.** 15 animals at about their real size (the small insects a little larger, so you can spot them): Swinhoe's tree lizards (斯文豪氏攀蜥), a Malayan night heron (黑冠麻鷺), a flock of Japanese white-eyes (綠繡眼), common bluebottle butterflies (青鳳蝶), insectivorous bats (食蟲蝙蝠), a red-bellied tree squirrel (赤腹松鼠) and carpenter bees (木蜂). They don't hop: every trip is planned through the voids and travelled along a smooth curve, speeding up and slowing down. To do that, each cube is turned into a distance field (how far every point is from the stone), and the way is searched on it, keeping to the middle of the tunnels and preferring the inside of the cubes to the air around them. Butterflies drift on from place to place; the bees hover, then dart; the white-eyes fly as a flock and perch on tops and cave floors; the bats roost upside down on the ceilings of the caves; the lizards and the squirrel run over every surface, up the walls and through the caves; the night heron stalks the tops and the ground slowly, stopping still with its neck out, and flies when it can't walk there. Every group is named with its animal, as in "Group 2 (Heron)" (group 4 is Human). Each kind belongs to a group: the lizards to group 1, the heron to 2, the white-eyes to 3, the butterflies to 4, the bats to 5, the squirrel to 6 and the carpenter bees to 7. In One by one, Matrix and Interfaces they keep to their own group's cube (and only show when it does); in Combined they roam the whole structure, flying from one cube's voids into the next. They ride along when the cubes move, find a new way when the cubes settle in another view, and move house when a cube is hidden or replaced. Click one for its name; a panel then offers **See through its eyes**: the camera rides at the animal's head with a very wide lens, looking where it looks (drag to orbit a little round what it's looking at; let go and the view drifts back), with ‹ › to hop to the next animal and Esc (or Back to the overview) to glide back out. **Follow an animal** in the Environment menu (I) does the same with the first animal in view. `?wildlife=1` starts with them on; Animals and Wildlife can be on together.

**Plants.** Wherever soil could gather in the stone, a pad of dark earth and a plant takes hold, as on Tainan's old walls and roofs. A crevice is an upward-facing floor (a slot, an inner corner, a pit, a ledge in a tunnel) walled in on at least three of eight sides within about 5 cm (so also the foot of a wall); how deep the walls go and how much sky its mouth sees decide what grows there. In the light: ladder brake fern (蜈蚣蕨, the fern of Tainan's walls), banyan seedlings (榕樹) with roots gripping the crack and aerial roots hanging into it, Spanish needles (大花咸豐草) in flower or gone to seed, hairy purslane (毛馬齒莧) with magenta flowers and creeping wood sorrel (酢漿草). In the shade: maidenhair fern (鐵線蕨), artillery plant (小葉冷水麻) and moss (苔蘚). Deep cracks get the plants that can grow out of them; each plant is sized to the room it has, and a frond or stem that would run into the stone is left out. They're found in the same distance field as the wildlife's (about 1 cm cells on a 0.45 m cube), up to 64 per cube, spaced about 3 cm apart, and are the same on every screen for the same version. They grow in when switched on, sway gently (more with **Wind** on), ride along when the cubes move, cast shadows, are cut by a section, die back where another cube covers them (the top of a bottom cube in Combined) and grow anew for a new version. They're only a picture: the sun exposure, rain and wind ignore them. `?plants=1` starts with them on.

**Interfaces.** The 3D view shows the selected group's cube and the cubes it touches (three each in a 2×2×2 cube), pulled apart. In each gap floats a drawing of the shared face, so you can see at a glance where voids run on into the neighbour. Click a face (in 3D, or its tab in the panel; clicking a neighbouring cube moves the focus to it) to open it in the panel. The drawing is the face as seen from the neighbour, with four kinds of area:

- **grey**: both cubes solid, so the surfaces touch;
- **red hatch**: both open, so **the voids connect**;
- **one group's colour**: only that cube has material there and the other is open.

A solid line shows this cube's edges in the plane, a dashed line the neighbour's. Next to it are the areas in m² and as a share of the shared face: solid surface touching, voids connecting, each one-sided area, and how much of each cube's voids on that face open into the other's. Areas are counted on a fine raster (about 0.6 mm per pixel on a 0.45 m face). Faces count as touching when the cubes' bounding boxes sit within 3% of a cube's size of each other. **Print** prints the selected face's drawing and numbers.

URL options: `?title=Studio%20Rotterdam` sets the heading, `?poll=5` the refresh interval in seconds, `?groups=8` the number of groups, `?explode=1` Combined's starting separation (0 = together, the default; 1 = each piece moves its own distance from the centre again; 0–3), `?view=matrix` the starting view, `?colors=model` (or `white`) the starting colours, `?rock=1` starts in stone, `?grid=1` with the reference grid on, `?labels=1` with the group labels on, `?negative=1` with the negative space on, `?plants=1` with the plants on, `?timeline=1` with the timeline open (labels and timeline start off). Sun: `?sun=1` starts with the sun on, `?day=172&time=15:00` (day of the year, 1–365) the moment, `?lat=…&lon=…&tz=…&place=…` another location, `?north=30` if north in the Rhino model is turned 30° anticlockwise from +Y.

## Publishing from Grasshopper

`grasshopper/WorkshopPush.py` is a Grasshopper Python script component that publishes geometry straight from a definition, to the same place as the Publish button. Set `SERVER_URL` and `WORKSHOP_KEY` at its top like in `WorkshopPublish.py`.

1. Drop a Python script component on the canvas (Rhino 7: *GhPython Script*; Rhino 8: *Python 3 Script* or *IronPython 2 Script*), open it and paste the whole file in.
2. Set up the inputs (zoom in on the component to add and rename them; right-click an input for its access and type hint):

   | Input | Access / type hint | What it is |
   |---|---|---|
   | `G` | List Access, GeometryBase | the cube: Breps, meshes, SubDs, extrusions (all of it is published together) |
   | `group` | int | the group number, 1–8 |
   | `push` | bool | a **Button**: each click publishes once |
   | `auto` | bool, optional | a **Boolean Toggle**: publishes whenever the geometry changes, at most once every 15 s (the last change is always sent) |
   | `colour` | Color, optional | the cube's colour on the screen; without it the group colour is used |
   | `dots` | List Access, Guid, optional | text dots to publish with the cube, as **points referenced from Rhino** (a *Point* parameter → *Set Multiple Points*): each point's **name** (Rhino: *Properties → Name*) is the dot's text |
   | `negative` | List Access, Guid, optional | the objects that cut the cube's voids, referenced from Rhino (a *Geometry* parameter → *Set Multiple Geometries*): published with it as **negative space** (like the Publish button's **NegativeSpace** option), which the screen can show very ghosted (**N**). A named object (Rhino: *Properties → Name*) shows its name as a text dot in its centre. Grasshopper-made geometry works too with type hint *GeometryBase*, but has no name |
   | `server`, `key` | str, optional | override `SERVER_URL` / `WORKSHOP_KEY` |

3. Rename the output to `status`: it says what happened. The component shows the group number underneath and turns orange or red when something needs attention.
4. Optional: right-click the component → *Create User Object…* to keep it in the toolbar.

**Text dots from points.** Text dots can't be referenced into Grasshopper in Rhino 7 without plug-ins, so the component uses points instead: put a point where the dot goes, give it a name in Rhino (*Properties → Name*), and set it in the Point parameter connected to `dots` (the type hint must be **Guid**, so the script can find the point's name). Each named point is published as a text dot showing its name, like the Publish button's **TextDots** option. While the component's preview is on, Rhino shows every point's name as a dot; a point without a name shows an orange *no name* dot and is left out. Renaming a point updates its dot straight away and, with **auto** on, publishes again. Text dots in `G` (from Rhino 8's Text Dot component) are published as dots too.

Geometry is meshed with the file's render-mesh settings and converted to metres, so it lines up with what's published from Rhino. **auto** is limited to one publish every 15 seconds because each publish costs a few Blob operations; dragging a slider would otherwise send dozens.

## Optional: every group inside your own Rhino

`grasshopper/WorkshopPull.py` is a Grasshopper Python script component that downloads the latest published version of every group and shows them in the Rhino viewport, each in its group colour (the same colours as the class screen). Set `SERVER_URL` at its top.

1. Drop a Python script component on the canvas (Rhino 7: *GhPython Script*; Rhino 8: *Python 3 Script* or *IronPython 2 Script*), open it and paste the whole file in.
2. Inputs, all optional (zoom in on the component to add and rename them):

   | Input | Type hint | What it is |
   |---|---|---|
   | `refresh` | bool | a **Button**: each click checks the server for new versions |
   | `auto` | bool | a **Boolean Toggle**: checks by itself every `every` seconds |
   | `every` | int | seconds between automatic checks (default 30, at least 10) |
   | `colours` | str | `group` (default), `model` (the colours the groups published with) or `white` |
   | `hide` | int | a **Number Slider** (integers, 0 to 8): the group to hide; 0 shows every group. Set the input to List Access to plug in several sliders and hide several groups |
   | `edges` | bool | `False` turns the edge lines off (on by default) |
   | `shading` | bool | `False` draws the cubes in flat colour, without light (shaded by default) |
   | `dots` | bool | `False` hides the text dots published with the cubes (shown by default) |
   | `negative` | bool | `True` shows the published negative space, very ghosted, each void in its own colour (the same as on the screen), with the names of its objects (off by default, like on the screen) |
   | `server` | str | overrides `SERVER_URL` |

3. Outputs: `M` (the meshes, one branch per group: `{1}`, `{2}`, …), `C` (one colour per branch), `G` (the group number of each branch) and `status`.

The component draws the cubes like the class screen: shaded in each group's colour with a matte finish (lit by the viewport's lights, with a soft fill on the shadow side), and the same dark edge lines wherever the surface turns by more than 28°, so the voids read clearly. It follows the component's preview (hide the component and the cubes go too); Grasshopper's own flat preview of `M` is switched off for this. For transparency or materials, turn its preview off and connect `M` and `C` to a *Custom Preview*. Bake `M` to keep a copy in the Rhino file. The pieces arrive at their real coordinates, scaled from the published metres to your file's units, so they sit in the template. Versions hidden in **Manage** are left out. Only new versions are downloaded, and a check reads the same cached list as the class screen, so a new publish can take up to a minute to appear (pressing **Update** on the screen speeds that up). Don't model on top of it: these are the published meshes, not the groups' working files.

## Managing the timeline

**File viewer** (M) lists every group with all its published versions, newest first. It asks for the workshop passcode (`WORKSHOP_KEY`) the first time, and remembers it until the browser tab is closed.

- **Hide** takes a version off the screen and off the timeline, but keeps the file; **Unhide** brings it back. Under the hood the file is renamed to `….hidden.3dm`, so nothing else needs to remember what's hidden.
- **Hide all** hides a whole group (its chip goes empty); a new publish from that group shows up again as usual.
- **Delete** removes a version for good, **Delete group** a group with all its versions; both ask first.
- **Show on screen** jumps the timeline to that version.

Each action costs a few advanced Blob operations (a listing, the change and the rebuilt list).

## A local copy (no internet)

To keep the session, or show it where there's no Wi-Fi, make a local copy: the page, its libraries (three.js, rhino3dm, fflate, jsPDF, html2canvas), the Archivo font, the logos and every published .3dm, with the page pointed at the copies. With Node 20 or later, from this folder:

```bash
node tools/make-local-copy.mjs
```

It goes into `local-copy/` (not committed). `--latest` copies only each group's newest version (about 20 MB instead of the whole timeline), `--out <folder>` puts it elsewhere and `--site <url>` copies another deployment. Running it again brings a copy up to date and skips the files it already has.

To open it, double-click **Open Tainan Squeeze (Windows).bat** or **Open Tainan Squeeze (Mac).command** in the copy (unzip it first if you've zipped it to pass on). A window opens with a small local server and the page opens in the default browser; keep the window open while you use it and close it to stop. Nothing needs installing: the launchers use Node if the computer has it, and otherwise PowerShell on Windows or Perl on a Mac, which are built in (`server/serve.mjs`, the server at the bottom of the `.bat`, `server/serve.pl`). If port 8080 is taken they use the next free one. The first time, Windows may say *Windows protected your PC* (More info → Run anyway) and macOS that it can't check the file (System Settings → Privacy & Security → Open Anyway). Double-clicking `index.html` doesn't work, because browsers won't load the 3D libraries from a file on the disk. Everything works as on the live site, timeline, reports and exports included, except Publish, Remove and Manage: the copy is read-only.

The launchers and servers live in `tools/local-copy/`; the script copies them in.

## Clearing between workshops

```bash
# remove everything
curl -X DELETE "https://your-project.vercel.app/api/publish?block=ALL" -H "x-workshop-key: blocks-2026"
# remove one group
curl -X DELETE "https://your-project.vercel.app/api/publish?block=3" -H "x-workshop-key: blocks-2026"
```
(`curl` is built into Windows 10+ and macOS.)

## Limits on the free Vercel plan

- Each publish uses 3 of the 2,000 monthly "advanced" Blob operations, so roughly 650 publishes a month. A 3-hour workshop with 8 groups publishing every 10 minutes uses about 450.
- The screen reads the server about 10 times a minute no matter how many browsers are open, well inside the free read allowance. Close the viewer outside class hours.
- Those reads go through Vercel's cache, which can be up to a minute behind, so a new publish takes up to a minute to appear by itself. **Update** (U) skips the cache: it lists the stored models and rebuilds the list from them, which costs 2 advanced Blob operations per press. Pressing it a few dozen times a session is fine; don't script it.
- Uploads are capped at 4 MB per group (Vercel's request limit is 4.5 MB). Massing models are usually well under 1 MB.
- Every version is kept (up to 100 per group) for the timeline, so storage grows with each publish: 8 groups × 100 versions × 200 KB is 160 MB. Check the storage your Vercel plan includes. Clear everything between workshops (see below).

## Troubleshooting

| Message | Fix |
|---|---|
| "Wrong workshop passcode" | `WORKSHOP_KEY` in the script doesn't match the Vercel environment variable (and redeploy after changing it). |
| "Server is missing the WORKSHOP_KEY environment variable" | Add it in Vercel and redeploy. |
| "can't reach https://…" | Check the URL in the script and the laptop's internet. |
| Viewer says "Can't reach the server" | Blob storage not connected to the project, or not redeployed after connecting. |
| A piece is in the wrong place in Combined | That group's file isn't based on the shared template coordinates. |
| A group's piece doesn't show | Publish it as meshes (or with render meshes saved). Only meshes, curves, and breps/extrusions that carry a render mesh can be drawn in the browser. |
