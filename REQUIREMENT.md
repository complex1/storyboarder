# Storyboard Tool — Product Requirement Document

## 1. Product Overview

Storyboard Tool is a visual planning app inside Pluto Labs that helps users create, organize, and export storyboards for animation, videos, short films, comics, reels, ads, and creative scenes.

The tool allows users to break a script or idea into multiple panels. Each panel can include a sketch, scene description, camera angle, dialogue, action notes, duration, and background details.

The main goal of Storyboard Tool is not perfect drawing. The goal is fast visual planning.

## 2. Product Goal

Storyboard Tool should help creators convert rough ideas into clear shot-by-shot visual plans.

Users should be able to:

* Create a storyboard project
* Add multiple scenes and panels
* Draw rough thumbnails
* Add dialogue and action notes
* Mention camera angle and shot type
* Reorder panels
* Preview the storyboard flow
* Export storyboard as image, PDF, or JSON
* Save projects locally in browser

## 3. Target Users

Storyboard Tool is useful for:

* Animators
* YouTubers
* Reel creators
* Short film creators
* Comic artists
* Motion designers
* Students
* Beginner storytellers
* Content creators
* Indie game creators

## 4. Core User Flow

```txt
Create new project
   ↓
Add scene
   ↓
Add storyboard panels
   ↓
Sketch rough frame
   ↓
Write action/dialogue/camera notes
   ↓
Reorder panels
   ↓
Preview full storyboard
   ↓
Export or save project locally
```

## 5. Main Features

## 5.1 Project Creation

User can create a new storyboard project.

Project fields:

```txt
Project title
Project description
Aspect ratio
Frame count
Created date
Updated date
```

Example:

```txt
Project Name: Cute Campus Love Scene
Aspect Ratio: 16:9
Description: A short romantic funny scene between two characters.
```

Supported aspect ratios:

```txt
16:9 — YouTube / short film
9:16 — Instagram Reel / YouTube Shorts
1:1 — Instagram post
4:3 — classic storyboard
Custom size
```

## 5.2 Storyboard Panel

Each storyboard panel represents one shot or frame.

Panel fields:

```txt
Panel number
Scene name
Shot title
Sketch/image
Action description
Dialogue
Camera angle
Shot type
Duration
Background notes
Character notes
Sound/music notes
Transition notes
```

Example panel:

```txt
Panel 01
Shot Type: Wide Shot
Camera Angle: Eye Level
Action: Girl walks into the classroom.
Dialogue: —
Duration: 3 seconds
Background: College classroom, soft morning light.
```

## 5.3 Add / Remove / Duplicate Panels

User should be able to:

```txt
Add new panel
Delete panel
Duplicate panel
Insert panel before
Insert panel after
Clear panel content
```

This helps users quickly build a storyboard without starting from scratch every time.

## 5.4 Reorder Panels

Users can drag and drop panels to change sequence.

Actions:

```txt
Move panel left
Move panel right
Move panel up
Move panel down
Drag and reorder
Auto update panel numbers
```

## 5.5 Drawing Canvas

Each panel should have a simple drawing area.

Drawing tools:

```txt
Pencil
Brush
Eraser
Line tool
Rectangle
Circle
Arrow
Text label
Undo drawing
Redo drawing
Clear drawing
```

Brush options:

```txt
Brush size
Brush color
Brush opacity
Hard brush
Soft brush
```

The drawing canvas should be simple and lightweight. It should focus on rough thumbnails, not advanced digital painting.

## 5.6 Upload Reference Image

Users can upload an image inside a panel.

Use cases:

```txt
Upload rough sketch
Upload character reference
Upload location reference
Upload screenshot
Upload frame reference
```

Image actions:

```txt
Upload image
Replace image
Crop image
Fit image to panel
Remove image
Draw over image
```

## 5.7 Shot Details

Each panel should include shot metadata.

Shot type options:

```txt
Extreme wide shot
Wide shot
Full shot
Medium shot
Close-up
Extreme close-up
Over-the-shoulder shot
Point-of-view shot
Two-shot
Insert shot
Cutaway shot
```

Camera angle options:

```txt
Eye level
High angle
Low angle
Top view
Side view
Front view
Back view
Dutch angle
Bird’s-eye view
Worm’s-eye view
```

Camera movement options:

```txt
Static
Pan left
Pan right
Tilt up
Tilt down
Zoom in
Zoom out
Dolly in
Dolly out
Follow shot
Handheld
```

## 5.8 Dialogue and Notes

Each panel should have text sections.

Text fields:

```txt
Action
Dialogue
Camera notes
Character notes
Background notes
Sound notes
Transition notes
```

Example:

```txt
Action:
Boy looks away nervously.

Dialogue:
Girl: Tum nervous ho?

Camera Notes:
Close-up on boy’s face. Slight zoom in.

Sound Notes:
Soft guitar background.
```

## 5.9 Scene Grouping

Users can group panels into scenes.

Example:

```txt
Scene 1: Classroom Intro
Panel 1
Panel 2
Panel 3

Scene 2: Cafe Conversation
Panel 4
Panel 5
Panel 6
```

Scene actions:

```txt
Add scene
Rename scene
Delete scene
Collapse scene
Expand scene
Move panel between scenes
```

## 5.10 Grid View

Storyboard panels should be shown in a grid.

Grid options:

```txt
2 columns
3 columns
4 columns
Custom grid
Compact view
Detailed view
```

Compact view shows:

```txt
Panel number
Sketch
Short action
Duration
```

Detailed view shows:

```txt
Panel number
Sketch
Action
Dialogue
Camera
Shot type
Duration
Notes
```

## 5.11 Timeline View

Timeline view shows panels in sequence like video flow.

Timeline item includes:

```txt
Panel thumbnail
Duration
Shot type
Scene name
Transition
```

Useful for checking story pacing.

## 5.12 Preview Mode

Preview mode lets users view the storyboard like a slideshow.

Features:

```txt
Play storyboard
Next panel
Previous panel
Auto-play by duration
Fullscreen preview
Show/hide notes
Show dialogue only
```

## 5.13 Export Options

Users should be able to export storyboard.

Export formats:

```txt
PNG image
PDF document
JSON project file
ZIP with images
```

PDF export should include:

```txt
Project title
Scene title
Panel number
Panel image
Action
Dialogue
Camera notes
Duration
```

Image export should support:

```txt
Export selected panel
Export current scene
Export full storyboard grid
```

## 5.14 Local Save

The app should work without backend.

Local save options:

```txt
Save project in browser
Auto-save project locally
Open recent projects
Rename project
Duplicate project
Delete project
Export project JSON
Import project JSON
```

Storage options:

```txt
localStorage for small metadata
IndexedDB for larger projects and images
```

## 6. Screen Layout

## 6.1 Dashboard Screen

```txt
------------------------------------------------
Storyboard Tool

[ New Project ] [ Import Project ]

Recent Projects
[ Campus Scene ]
[ Funny Reel ]
[ Product Ad Storyboard ]
------------------------------------------------
```

## 6.2 Editor Screen

```txt
------------------------------------------------
Storyboard Tool / Project Name

[ Add Panel ] [ Add Scene ] [ Preview ] [ Export ]

------------------------------------------------
| Toolbar        | Storyboard Grid                 |
| Pencil         | [Panel 1] [Panel 2] [Panel 3]   |
| Brush          | [Panel 4] [Panel 5] [Panel 6]   |
| Eraser         |                                  |
| Shape          |                                  |
------------------------------------------------
| Selected Panel Details                         |
| Action                                           |
| Dialogue                                         |
| Camera Notes                                     |
| Duration                                         |
------------------------------------------------
```

## 6.3 Panel Detail Screen

```txt
------------------------------------------------
Panel 01

[ Drawing Canvas / Uploaded Image ]

Shot Type
[ Close-up ]

Camera Angle
[ Eye Level ]

Action
[ Boy looks nervous ]

Dialogue
[ Girl: Tum nervous ho? ]

Duration
[ 3 sec ]

[ Save Panel ] [ Duplicate ] [ Delete ]
------------------------------------------------
```

## 6.4 Mobile Layout

```txt
Storyboard Tool

[ Add Panel ] [ Preview ] [ Export ]

Tabs:
[ Panels ] [ Draw ] [ Notes ] [ Timeline ]

Panel 01
[ Sketch Area ]

Action
[ Write action here ]

Dialogue
[ Write dialogue here ]
```

## 7. UI Components

## 7.1 Header

Contains:

```txt
Project name
Save status
Preview button
Export button
Theme toggle
```

## 7.2 Left Toolbar

Contains drawing tools:

```txt
Select
Pencil
Brush
Eraser
Line
Shape
Text
Image upload
Undo
Redo
```

## 7.3 Storyboard Grid

Contains all panels in order.

Each panel card shows:

```txt
Panel number
Thumbnail
Scene name
Shot type
Duration
Short action text
```

## 7.4 Right Properties Panel

Contains selected panel details:

```txt
Shot type
Camera angle
Camera movement
Duration
Action
Dialogue
Notes
```

## 7.5 Bottom Timeline

Optional timeline strip:

```txt
Panel thumbnails
Duration
Scene markers
Transitions
```

## 8. Functional Requirements

## 8.1 Create Project

User can create a storyboard project with title and aspect ratio.

## 8.2 Add Panel

User can add a new panel to the current scene.

Default panel data:

```js
{
  id: "panel_001",
  sceneId: "scene_001",
  order: 1,
  title: "",
  imageData: null,
  action: "",
  dialogue: "",
  shotType: "wide-shot",
  cameraAngle: "eye-level",
  cameraMovement: "static",
  duration: 3,
  notes: ""
}
```

## 8.3 Edit Panel

User can edit:

```txt
Sketch
Image
Action
Dialogue
Shot type
Camera angle
Camera movement
Duration
Notes
```

## 8.4 Reorder Panels

When user reorders panels, order values should update automatically.

## 8.5 Save Locally

The app should auto-save changes locally.

Suggested behavior:

```txt
Auto-save every few seconds
Auto-save after panel edit
Show “Saved” status
Show “Unsaved changes” status
```

## 8.6 Export PDF

The PDF should show panels in a clean storyboard layout.

PDF layout options:

```txt
2 panels per page
4 panels per page
6 panels per page
Grid layout
Detailed layout
```

## 8.7 Import / Export Project

Users can export full project JSON and import later.

Project JSON should include:

```txt
Project info
Scenes
Panels
Notes
Image data references
Settings
```

## 9. Data Structure

## 9.1 Project Object

```js
const project = {
  id: "project_001",
  title: "Campus Love Scene",
  description: "A short romantic funny scene.",
  aspectRatio: "16:9",
  createdAt: "2026-06-23T10:00:00.000Z",
  updatedAt: "2026-06-23T10:00:00.000Z",
  scenes: [],
  settings: {
    gridColumns: 3,
    theme: "dark",
    showNotes: true
  }
};
```

## 9.2 Scene Object

```js
const scene = {
  id: "scene_001",
  title: "Classroom Intro",
  description: "Opening classroom scene.",
  order: 1,
  panels: []
};
```

## 9.3 Panel Object

```js
const panel = {
  id: "panel_001",
  sceneId: "scene_001",
  order: 1,
  title: "Girl enters classroom",
  imageData: null,
  thumbnailData: null,
  action: "Girl enters the classroom and looks around.",
  dialogue: "",
  shotType: "wide-shot",
  cameraAngle: "eye-level",
  cameraMovement: "static",
  duration: 3,
  backgroundNotes: "Classroom with morning light.",
  characterNotes: "Girl looks calm and curious.",
  soundNotes: "Soft ambient classroom sound.",
  transition: "cut",
  createdAt: "2026-06-23T10:00:00.000Z",
  updatedAt: "2026-06-23T10:00:00.000Z"
};
```

## 10. MVP Scope

Version 1 should include:

```txt
Create project
Add panels
Delete panels
Duplicate panels
Reorder panels
Simple drawing canvas
Upload image in panel
Add action text
Add dialogue text
Add shot type
Add camera angle
Add duration
Grid view
Preview mode
Save locally
Export as PNG
Export as PDF
Export/import JSON
Responsive layout
```

## 11. Version 2 Features

Add:

```txt
Scene grouping
Timeline view
Camera movement field
Transition field
Advanced notes section
Search panels
Filter by scene
Panel templates
Keyboard shortcuts
Dark/light mode
Recent projects
Auto-save status
```

## 12. Version 3 Features

Add:

```txt
Animatic preview
Audio notes
Voice note attachment
Frame timing preview
Character library
Background library
Reusable assets
Shot list export
CSV export
Storyboard templates
PDF layout customization
```

## 13. Panel Templates

Useful templates:

```txt
Blank panel
Dialogue panel
Action panel
Close-up panel
Wide shot panel
Over-the-shoulder panel
Reaction shot panel
Transition panel
```

## 14. Keyboard Shortcuts

```txt
Ctrl + S: Save project
Ctrl + Z: Undo
Ctrl + Y: Redo
Ctrl + D: Duplicate panel
Delete: Delete panel
Ctrl + E: Export
Space: Preview
Arrow keys: Move between panels
```

## 15. Privacy

Storyboard Tool should be private by default.

```txt
No backend required
No login required
No cloud upload
All projects stay in browser
Export/import gives user control
```

## 16. Suggested Tech Stack

```txt
React
TypeScript
Canvas API
IndexedDB
localStorage
jsPDF
html2canvas
File System Access API
```

Optional libraries:

```txt
fabric.js for canvas editing
konva.js for canvas objects
dnd-kit for drag and drop
idb for IndexedDB wrapper
jspdf for PDF export
html-to-image for image export
```

## 17. Success Metrics

Since this is a local client-side tool, success can be measured by:

```txt
Number of projects created locally
Number of panels created
Number of exports
Average panels per project
Most used aspect ratio
Most used export format
```

No personal data should be collected unless analytics are intentionally added later.

## 18. Product Positioning

Storyboard Tool is a simple, private, browser-based planning app for visual creators. It helps users convert scripts, scenes, and rough ideas into clear storyboard panels with sketches, dialogue, camera notes, and timing.

## 19. Tagline

Plan your story, shot by shot.
