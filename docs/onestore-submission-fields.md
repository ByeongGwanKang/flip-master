# ONE store Submission Fields

Use this document to fill the ONE store validation-blocking fields for Flip Master.

## 1. Binary

Status: not ready for final submission.

Do not upload the debug APK as the final review binary:

```text
C:\Github\flip-master\android\app\build\outputs\apk\debug\app-debug.apk
```

Required final binary:

```text
Signed release AAB
```

Build command after release signing is configured:

```powershell
npm run android:build:release
```

Current blocker:

```text
android/key.properties is missing.
```

Create `android/key.properties` from `android/key.properties.example`, fill it with the release keystore values, then rebuild.

## 2. Short Description Korean

Recommended:

```text
팬을 튕겨 음식을 뒤집고 정확한 타이밍으로 착지시키는 캐주얼 점수 게임
```

Alternative:

```text
짧고 경쾌하게 즐기는 팬 플립 타이밍 게임
```

## 3. Product Description Korean

```text
Flip Master는 팬을 조작해 음식을 공중으로 튕기고, 목표 각도에 가깝게 착지시키는 모바일 캐주얼 게임입니다.

간단한 터치 조작만으로 바로 플레이할 수 있으며, 짧은 시간 안에 더 높은 점수를 노리는 집중형 게임 경험을 제공합니다. 착지 각도와 타이밍에 따라 점수가 달라지고, 연속 성공을 통해 더 높은 기록에 도전할 수 있습니다.

주요 특징
- 간단한 터치 기반 조작
- 짧은 플레이 시간에 어울리는 캐주얼 게임성
- 각도와 타이밍에 따른 점수 판정
- 로컬 최고 점수 저장
- 세로 화면에 최적화된 모바일 UI

본 원스토어 버전은 광고, 결제, 로그인, 외부 리더보드 기능 없이 플레이할 수 있습니다.
```

## 4. Graphic Information Korean

Console text, if a description field is shown:

```text
Flip Master의 핵심 플레이 장면을 보여주는 그래픽입니다. 팬 위에서 음식이 공중으로 뒤집히는 순간과 점수 도전의 경쾌한 분위기를 강조합니다.
```

Asset concept:

```text
밝은 배경, 중앙의 프라이팬, 공중에서 뒤집히는 음식, Flip Master 타이틀, 캐주얼하고 깔끔한 모바일 게임 분위기
```

Required asset status: needs final image export.

Recommended filename:

```text
store-assets/onestore/graphic-ko.png
```

## 5. Representative Icon Korean

Asset concept:

```text
프라이팬과 뒤집히는 음식을 단순하고 선명하게 표현한 Flip Master 앱 아이콘
```

Current Android icon candidate:

```text
C:\Github\flip-master\android\app\src\main\res\mipmap-xxxhdpi\ic_launcher.png
```

Submission recommendation:

```text
Create and upload a custom store icon instead of the default Capacitor launcher icon.
```

Recommended filename:

```text
store-assets/onestore/icon-ko.png
```

## 6. Screenshots Korean

Required screenshot set:

```text
1. 시작 화면: Flip Master 타이틀과 게임 시작 버튼이 보이는 화면
2. 플레이 화면: 팬과 음식이 움직이며 점수/HUD가 보이는 화면
3. 성공 판정 화면: Good/Great/Perfect 등 점수 피드백이 보이는 화면
4. 게임오버 화면: 최종 점수와 최고 점수, 다시 시작 버튼이 보이는 화면
```

Caption options:

```text
간단한 터치로 팬을 조작해 음식을 뒤집어 보세요.
```

```text
정확한 각도와 타이밍으로 착지시키면 더 높은 점수를 얻을 수 있습니다.
```

```text
연속 성공으로 최고 점수에 도전하세요.
```

```text
짧고 빠르게 즐길 수 있는 모바일 캐주얼 게임입니다.
```

Recommended filenames:

```text
store-assets/onestore/screenshot-01-ready.png
store-assets/onestore/screenshot-02-play.png
store-assets/onestore/screenshot-03-success.png
store-assets/onestore/screenshot-04-game-over.png
```

Important QA note:

```text
Capture screenshots only after the visible Korean text in the app build is verified as not broken.
```

## 7. Keywords Korean

Recommended:

```text
플립, 팬게임, 캐주얼게임, 타이밍게임, 점수게임, 미니게임, 터치게임, 모바일게임, 음식게임, 기록도전
```

Search-friendly alternative:

```text
플립마스터, Flip Master, 팬 뒤집기, 음식 뒤집기, 캐주얼, 타이밍, 미니게임, 터치, 점수, 최고기록
```

## Ready-to-Enter Items

- Short description
- Product description
- Keywords
- Graphic information text, if the console asks for text

## File Items Still Required

- Signed release AAB
- Store graphic image
- Custom representative icon
- Store screenshots
