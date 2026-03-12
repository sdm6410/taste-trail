# [포트폴리오] TravelLens - 사진 하나로 완성되는 나만의 프리미엄 여행 코스

## 1. 프로젝트 개요
**TravelLens**는 사용자가 업로드한 한 장의 사진과 간단한 음식 취향을 바탕으로, AI(Gemini/Gemma)가 최적의 여행 코스를 설계해주는 스마트 여행 큐레이션 플랫폼입니다. 단순한 검색을 넘어, 직관적인 스와이프 인터페이스와 커뮤니티 피드를 통해 여행의 발견부터 기록까지 통합된 경험을 제공합니다.

---

## 2. 주요 기능 (Key Features)

### 📸 AI 스마트 코스 추천 (Smart Search)
- **Multi-modal AI 분석**: 사용자가 업로드한 이미지와 텍스트를 분석하여 맞춤형 목적지, 맛집, 명소를 추천합니다.
- **실시간 위치 연동**: 지도 API와 브라우저 지오로케이션을 활용해 현재 위치 기반의 최적 동선을 생성합니다.
- **멀티 모델 지원**: Google Gemini 2.0 및 로컬 LLM(Ollama/Gemma) 중 선택하여 고성능 또는 프라이버시 중심의 분석이 가능합니다.

### ⚡ 카드 스와이프 발견 (Swipe Discover)
- **Tinder-style 인터페이스**: Framer Motion을 활용한 부드러운 애니메이션으로 여행지를 직관적으로 탐색합니다.
- **위시리스트 저장**: 마음에 드는 장소를 오른쪽으로 스와이프하여 즉시 '나만의 여행 책'에 저장할 수 있습니다.

### 🗺️ 스마트 여행 북 (Collection & Status)
- **상태 관리**: 저장된 장소를 '가보고 싶은 곳'과 '가본 곳'으로 구분하여 관리합니다.
- **지도 핀 기능**: 저장한 모든 장소를 한눈에 확인하고 동선을 파악할 수 있는 인터랙티브 지도를 제공합니다.

### 💬 지역 기반 커뮤니티 피드 (Community Feed)
- **현장감 있는 후기**: 다녀온 장소에 대한 사진 중심의 리뷰를 공유합니다.
- **지리 레퍼런스**: 모든 게시글은 실제 지도 위치와 링크되어 다른 사용자의 경로를 쉽게 따라갈 수 있습니다.

---

## 3. UI/UX 디자인 (Visual Experience)

````carousel
![AI 스마트 검색 UI](docs/assets/travel_lens_search_ui_1773332067426.png)
AI가 분석하는 스마트 검색 화면
<!-- slide -->
![카드 스와이프 발견 인터페이스](docs/assets/travel_lens_swipe_ui_1773332083101.png)
직관적인 틴더 스타일 장소 탐색
<!-- slide -->
![프리미엄 커뮤니티 피드](docs/assets/travel_lens_community_ui_1773332114601.png)
고급스러운 디자인의 실시간 후기 공유
````

---

## 4. 기술 스택 (Tech Stack)

| 구분 | 기술 | 이유 |
| :--- | :--- | :--- |
| **Frontend** | React, Vite | 컴포넌트 기반 구조와 빠른 개발 환경 구축 |
| **Styling** | Vanilla CSS, Framer Motion | 유리한 Glassmorphism 디자인 및 고도화된 마이크로 인터랙션 구현 |
| **Backend** | Node.js, Express | 멀티모달 AI 연동을 위한 가벼운 API 서버 구축 |
| **AI/ML** | Google Gemini, Ollama (Gemma) | 최신 LLM 기술을 활용한 지능형 이미지/텍스트 분석 |
| **Map/Geo** | Leaflet, OpenStreetMap | 비용 효율적이고 강력한 지리 정보 시각화 |

---

## 5. 핵심 성과 및 도전 과제 (Technical Challenges)

### 🧩 멀티모달 AI 프롬프트 엔지니어링
- **문제**: AI의 응답이 정형화되지 않아 프론트엔드 파싱 에러 발생 가능성이 있었습니다.
- **해결**: 서버측에서 응답 형식을 JSON으로 강제하고, `generateContent`의 `responseMimeType` 설정을 통해 안정적인 데이터 흐름을 확보했습니다.

### 💎 프리미엄 UI/UX 구현 (Glassmorphism)
- **문제**: 일반적인 웹 디자인보다 더 고급스러운 '프리미엄' 느낌을 주어야 했습니다.
- **해결**: 반투명 배경 무늬(blob), Backdrop-filter, 복잡한 그라데이션 및 Framer Motion의 `useMotionValue`를 활용한 물리 법칙 기반 애니메이션을 적용했습니다.

### 📍 지리 정보 통합 및 최적화
- **문제**: 위도/경도 데이터와 실제 주소 간의 매끄러운 변환이 필요했습니다.
- **해결**: Nominatim Open API를 사용한 리버스 지오코딩을 구현하고, Leaflet 마커의 동적 렌더링을 통해 지도 데이터를 실시간으로 업데이트했습니다.

---

## 6. 아키텍처 (System Architecture)
```mermaid
graph TD
    User([사용자]) -- 사진/취항 전송 --> React[React SPA]
    React -- API 요청 --> Express[Express Server]
    Express -- Multimodal Input --> AI[Gemini / Gemma API]
    AI -- Structured JSON --> Express
    Express -- Result Data --> React
    React -- 지리 정보 확인 --> Map[Leaflet/OSM]
    React -- 로컬 저장 --> LocalStorage[(Local Storage)]
```
