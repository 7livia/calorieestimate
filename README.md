# CalorieEstimate
 
An AI-powered mobile calorie tracker for Android that uses your camera and a credit card as a physical ruler to estimate food portions and calories accurately.
 
---
 
## Screenshots

<table>
  <tr>
    <td align="center"><img src="docs/screenshots/01-home.jpg" width="220"><br><sub>Home — heart tracker</sub></td>
    <td align="center"><img src="docs/screenshots/02-todays-meals.jpg" width="220"><br><sub>Today's meals</sub></td>
    <td align="center"><img src="docs/screenshots/04-log-food-sheet.jpg" width="220"><br><sub>Log food: manual, barcode, camera</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/screenshots/05-choose-food.jpg" width="220"><br><sub>Food search</sub></td>
    <td align="center"><img src="docs/screenshots/07-camera-card-guide.jpg" width="220"><br><sub>Camera with card guide</sub></td>
    <td align="center"><img src="docs/screenshots/08-measurement.jpg" width="220"><br><sub>Scale + plate measurement</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/screenshots/03-history.jpg" width="220"><br><sub>History — 7-day chart + log</sub></td>
    <td align="center"><img src="docs/screenshots/09-profile.jpg" width="220"><br><sub>Profile — progress, BMI, target</sub></td>
    <td align="center"><img src="docs/screenshots/10-weight-log.jpg" width="220"><br><sub>Weight log</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/screenshots/11-profile-goal.jpg" width="220"><br><sub>Your details + goal</sub></td>
    <td></td>
    <td></td>
  </tr>
</table>

## How it works
 
Most AI calorie trackers fail because they guess portion size from a 2D photo with no scale reference. CalorieEstimate fixes this by using a **credit card as a ruler** (ISO standard 85.6 × 54mm) placed next to your plate. Once the card is detected, the app knows exactly how many pixels equal 1mm — which means it can measure your plate diameter and estimate food volume with significantly less error.
 
After the photo is taken, **Claude Vision** identifies every food item, estimates weights using the plate measurements, and returns a structured breakdown. You can edit anything it gets wrong before logging. Restaurant oil and butter baselines are applied automatically based on cuisine type and cooking method, since eating out is where most people use calorie tracking and restaurant portions include hidden fats home cooks don't account for.
 
---
 
## Features
 
- **Camera with card guide** — fit a bank card into the on-screen frame; it's detected by a frame processor and used as a ruler (85.6 × 54 mm). If no card is detected, the guide itself sets the scale. Plate diameter is measured and shown after capture
- **AI food analysis** — Claude Vision identifies food items, estimates weights and cal/100g, detects cooking method and cuisine type
- **Editable food cards** — correct the AI's guess, cooking method picker, live calorie recalculation; "Add a missing food" searches real foods
- **Restaurant baselines** — automatic hidden calorie adders for stir fry, pan seared proteins, pasta, grilled items, curries, and more
- **Calorie breakdown** — per-item bar chart, baseline rows, uncertainty range
- **Barcode scanning** — scan EAN/UPC barcodes and look the product up in Open Food Facts by number (no AI); type the number if it won't scan
- **Food search** — ~140 built-in common foods (instant, offline, English + Albanian names) plus Open Food Facts for branded products
- **Home tab** — heart-shaped daily tracker plus Today's meals (Breakfast, Lunch, Dinner, Snacks); one **+** opens manual, barcode or camera
- **History tab** — 7-day bar chart with goal line, meal log grouped by day, swipe to delete
- **Profile tab** — sex, age, height, weight, optional body fat %, goal, start/goal weight, activity; progress bar, BMI, daily calorie target, estimated time to goal
- **Weight log** — log weight over time, chart against the goal (pink = toward goal, amber = away), 7-day / 30-day / since-start change
- **Persistent storage** — AsyncStorage
- **Dev tools** (debug builds only) — load ~4 weeks of demo data from the bottom of the Profile tab, or clear everything

## Tech stack
 
| Layer | Library |
|---|---|
| Framework | React Native 0.73 |
| Language | TypeScript 5.0 |
| Navigation | React Navigation v6 (native stack) |
| Camera | react-native-vision-camera v3 |
| Frame processor | react-native-worklets-core worklet (JS, upgradeable to OpenCV native plugin) |
| Graphics | react-native-svg |
| Storage | @react-native-async-storage/async-storage |
| File system | react-native-fs |
| AI | Anthropic Claude Vision API |
 
---
 
## Project structure
 
```
CalorieEstimate/
├── App.tsx                          # Root — NavigationContainer + GestureHandler
├── babel.config.js                  # Reanimated plugin (must be last)
├── tsconfig.json
├── package.json
├── requirements.txt
└── src/
    ├── types.ts                     # Shared types: DetectionResult, FoodItem, etc.
    ├── CameraRulerScreen.tsx        # Screen 1: camera + card/plate detection
    ├── FoodAnalysisScreen.tsx       # Screen 2: AI analysis + editable food cards
    ├── HistoryScreen.tsx            # Screen 3: daily ring + weekly chart + meal log
    │
    ├── navigation/
    │   ├── RootNavigator.tsx        # Native stack: History → Camera → FoodAnalysis
    │   └── types.ts                 # RootStackParamList + per-screen nav/route types
    │
    ├── screens/                     # Thin wrappers connecting nav props to screens
    │   ├── HistoryScreenWrapper.tsx
    │   ├── CameraScreenWrapper.tsx
    │   └── FoodAnalysisScreenWrapper.tsx
    │
    ├── components/
    │   ├── ScaleOverlay.tsx         # Live AR bounding boxes + scale bar
    │   ├── MeasurementResult.tsx    # Post-capture bottom sheet with measurements
    │   ├── FoodItemCard.tsx         # Editable food item card with method picker
    │   ├── CalorieBreakdown.tsx     # Per-item bar chart + totals
    │   ├── DailyRing.tsx            # SVG arc progress ring
    │   ├── WeeklyChart.tsx          # 7-day bar chart
    │   └── LogEntryRow.tsx          # Swipeable meal log entry
    │
    ├── api/
    │   └── analyzeFood.ts           # Claude Vision API call → structured food items
    │
    ├── utils/
    │   ├── logStorage.ts            # AsyncStorage read/write, groupByDay, weekly totals
    │   └── restaurantBaselines.ts   # Hidden calorie rules by cuisine + cooking method
    │
    └── frameProcessors/
        └── detectCardAndPlate.ts    # Reanimated worklet: card detection + plate sizing
```
 
---
 
## Setup
 
### Prerequisites
 
- Node.js LTS
- Android Studio (for build tools and emulator)
- An Android device or emulator with API level 26+
- An Anthropic API key — get one at https://console.anthropic.com
### Install
 
```powershell
npm install
```
 
### Environment
 
Create a `.env` file in the project root:
 
```
ANTHROPIC_API_KEY=your_key_here
```
 
`react-native-config` (already in `package.json`) reads it at build time, so **rebuild the app** after changing `.env`. Add `.env` to `.gitignore`.

> Note: the key ships inside the app binary, so anyone with the APK can extract it. Fine for personal use; for a public release, call the API through a small backend instead.

### Android setup

Already done in `android/`: `CAMERA` permission in `AndroidManifest.xml`, `minSdkVersion = 26` (required by VisionCamera v3), and the react-native-config `dotenv.gradle` hook in `android/app/build.gradle`.

You need JDK 17 and the Android SDK (installed via Android Studio).

> Native library versions are pinned with `~` to the React Native 0.73 era. Don't run "update all" tools on `package.json` — upgrading React Native means upgrading the native libraries and `android/` together.

### Run on device
 
Enable **USB debugging** on your Android phone (Settings → About phone → tap Build number 7 times → Developer Options → USB debugging), plug in via USB, then:
 
```powershell
npx react-native run-android
```
 
---
 
## Accuracy notes
 
| Error source | Without ruler | With ruler |
|---|---|---|
| Volume estimation | ±60% | ±20% |
| Food classification | ±10% | ±10% |
| Density lookup | ±15% | ±15% |
| Hidden fats (restaurant) | unaccounted | baseline applied |
| **Total typical error** | **±500–1000 cal** | **±150–300 cal** |
 
Accuracy improves further when:
- The card is flat and fully visible
- Good even lighting (avoid harsh shadows across the plate)
- The plate is circular and unobstructed
- The user corrects any misidentified food items
For production-grade detection, replace the JS frame processor with a native OpenCV plugin using `findContours` → `approxPolyDP` for card detection and `HoughCircles` for plate detection.
 
---
 
## Roadmap
 
- [ ] Settings screen (daily calorie goal, units)
- [ ] Meal detail drill-down screen
- [ ] Native OpenCV frame processor for better card detection
- [ ] ARCore depth API for food height/volume estimation
- [ ] Barcode scanning for packaged foods
- [ ] Export to CSV
---
 
## License
 
MIT