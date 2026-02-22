import React, { useState, useRef, useEffect } from 'react';
import './App.css';

// 1. 지도 관련 컴포넌트와 스타일 불러오기
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';

// Leaflet 마커 아이콘 경로 문제 해결 (React에서 흔히 발생)
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});


function App() {
  const [image, setImage] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [user, setUser] = useState({ name: 'Guest', email: 'guest@local', picture: null });
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [foodText, setFoodText] = useState('');
  const [location, setLocation] = useState('');
  const [useLocationSearch, setUseLocationSearch] = useState(false);
  const [locationCoords, setLocationCoords] = useState(null);
  const [locationName, setLocationName] = useState('');
  const [locationStatus, setLocationStatus] = useState('idle'); // idle, loading, success, error
  const [aiModel, setAiModel] = useState('gemma3:4b');
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [isDragActive, setIsDragActive] = useState(false);
  const inputRef = useRef(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalData, setModalData] = useState(null);
  const closeBtnRef = useRef(null);
  const [consentStatus, setConsentStatus] = useState('unknown'); // 'unknown'|'granted'|'denied'
  const [consentLogs, setConsentLogs] = useState([]);
  const [showConsentLogs, setShowConsentLogs] = useState(false);
  const [toast, setToast] = useState(null);

  const signOut = async () => {
    const token = user?.accessToken;
      const tryRevoke = async (attempt = 1) => {
      if (!token) return true;
      try {
      const apiBase = import.meta.env.VITE_API_BASE_URL;
        const res = await fetch(`${apiBase.replace(/\/$/, '')}/revoke`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token })
        });
        if (res.ok) return true;
        throw new Error('revoke_failed');
      } catch (err) {
        if (attempt < 3) {
          await new Promise(r => setTimeout(r, 700 * attempt));
          return tryRevoke(attempt + 1);
        }
        return false;
      }
    };

    setToast({ type: 'info', text: '로그아웃 중... 토큰 폐기 시도' });
    const ok = await tryRevoke();
    if (ok) {
      setToast({ type: 'success', text: '성공적으로 로그아웃되었습니다.' });
    } else {
      setToast({ type: 'warn', text: '토큰 폐기에 실패했습니다. 수동으로 재시도하세요.' });
      setConsentLogs(l => [{ time: Date.now(), event: 'revoke_failed' }, ...l].slice(0,10));
    }
    setTimeout(() => setToast(null), 3500);
    setUser(null);
    setConsentStatus('unknown');
  };

  // Initialize Google Identity Services (removed since not using)
  useEffect(() => {
    // Google login disabled
  }, []);

  // OAuth token client (removed since not using Google)
  const tokenClientRef = useRef(null);
  useEffect(() => {
    // Token client disabled
  }, []);

  const requestUserAccessToken = () => {
    // No-op
  };

  const handleLocationToggle = (enabled) => {
    setUseLocationSearch(enabled);
    if (enabled) {
      setLocationStatus('loading');
      let gpsCompleted = false;

      const getLocationName = async (lat, lng) => {
        try {
          const response = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&language=ko`);
          const data = await response.json();
          const name = data.address?.city || data.address?.county || data.address?.region || `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
          return name;
        } catch (err) {
          return `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
        }
      };

      const fetchIPBasedLocation = async () => {
        try {
          const response = await fetch('https://ipapi.co/json/');
          const data = await response.json();
          if (data.latitude && data.longitude) {
            const name = await getLocationName(data.latitude, data.longitude);
            setLocationCoords({ lat: data.latitude, lng: data.longitude });
            setLocationName(name);
            setLocationStatus('success');
            setToast({ type: 'success', text: `IP 위치 감지됨: ${name}` });
            setTimeout(() => setToast(null), 3500);
          } else {
            throw new Error('No coordinates in IP response');
          }
        } catch (err) {
          setLocationStatus('error');
          setToast({ type: 'error', text: '위치 감지 실패. 다시 시도해주세요.' });
          setTimeout(() => setToast(null), 3500);
        }
      };

      // Try GPS first (works on mobile with permission)
      if ('geolocation' in navigator) {
        const timeoutId = setTimeout(() => {
          if (!gpsCompleted) {
            fetchIPBasedLocation();
          }
        }, 5000);

        navigator.geolocation.getCurrentPosition(
          async (position) => {
            gpsCompleted = true;
            clearTimeout(timeoutId);
            const { latitude, longitude } = position.coords;
            const name = await getLocationName(latitude, longitude);
            setLocationCoords({ lat: latitude, lng: longitude });
            setLocationName(name);
            setLocationStatus('success');
            setToast({ type: 'success', text: `GPS 위치 감지됨: ${name}` });
            setTimeout(() => setToast(null), 3500);
          },
          (error) => {
            if (!gpsCompleted) {
              gpsCompleted = true;
              clearTimeout(timeoutId);
              fetchIPBasedLocation();
            }
          }
        );
      } else {
        // Geolocation not supported, try IP-based
        fetchIPBasedLocation();
      }
    } else {
      setLocationCoords(null);
      setLocationName('');
      setLocationStatus('idle');
    }
  };

  const openModal = (place) => {
    setModalData(place);
    setModalOpen(true);
    // focus will be applied after render
    setTimeout(() => closeBtnRef.current && closeBtnRef.current.focus(), 0);
  };

  const closeModal = () => {
    setModalOpen(false);
    setModalData(null);
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setImage(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragActive(false);
    const file = e.dataTransfer.files && e.dataTransfer.files[0];
    if (file) {
      setImage(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragActive(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragActive(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!image || !foodText) {
      alert("사진과 먹고 싶은 음식을 모두 입력해주세요!");
      return;
    }

    setIsLoading(true);
    try {
      const fd = new FormData();
      fd.append('image', image);
      fd.append('foodText', foodText);
      if (useLocationSearch && locationCoords) {
        fd.append('userLat', locationCoords.lat);
        fd.append('userLng', locationCoords.lng);
        fd.append('locationName', locationName);
      }
      fd.append('aiModel', aiModel);
      if (user && user.credential) fd.append('id_token', user.credential);

      const headers = {};
      if (user && user.accessToken) headers['Authorization'] = `Bearer ${user.accessToken}`;
      const apiBase = import.meta.env.VITE_API_BASE_URL;
      const resp = await fetch(`${apiBase.replace(/\/$/, '')}/analyze`, {
        method: 'POST',
        headers,
        body: fd
      });
      const data = await resp.json();
      // map mock structure to result
      if (data && data.result) {
        setResult(data.result);
      } else if (data && data.result === undefined && data.result) {
        setResult(data.result);
      } else {
        // fallback to previous mock
        setResult({
          location: { name: '제주도 월정리 해수욕장', lat: 33.55635, lng: 126.79584 },
          restaurants: [],
          touristSpots: []
        });
      }
    } catch (err) {
      setLocationStatus('error');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="app-container">
      <h1>📸 AI 트래블 가이드</h1>
      <p className="subtitle">당신의 사진 속 장소를 분석하고 최고의 코스를 추천합니다.</p>

      <form onSubmit={handleSubmit} className="input-form" aria-labelledby="main-form">
        {/* 0. 옵션 설정 */}
        <div className="options-section">
          <div className="option-row">
            <div className="option-group">
              <label htmlFor="location-toggle">📍 위치 기반 검색</label>
              <div className="toggle-wrapper">
                <input 
                  id="location-toggle"
                  type="checkbox" 
                  checked={useLocationSearch} 
                  onChange={(e) => handleLocationToggle(e.target.checked)}
                  disabled={locationStatus === 'loading'}
                  className="toggle-input"
                />
                <span className="toggle-label">
                  {locationStatus === 'loading' && '위치 감지 중...'}
                  {locationStatus === 'success' && '✓ 위치 감지됨'}
                  {locationStatus === 'error' && '✗ 감지 실패'}
                  {locationStatus === 'idle' && (useLocationSearch ? '활성화' : '비활성화')}
                </span>
              </div>
              {locationCoords && (
                <div className="location-display">
                  📍 {locationName}
                </div>
              )}
            </div>
          </div>
          <div className="option-row">
            <div className="option-group">
              <label htmlFor="ai-model">🤖 AI 모델 선택</label>
              <select
                id="ai-model"
                value={aiModel}
                onChange={(e) => setAiModel(e.target.value)}
                className="model-select"
              >
                <option value="gemma3:4b">Gemma 3 (4B - 빠름)</option>
                <option value="gemma:7b">Gemma (7B - 균형)</option>
                <option value="neural-chat">Neural Chat (빠른 응답)</option>
              </select>
            </div>
          </div>
        </div>

        {/* 1. 이미지 업로드 */}
        <div className="input-group">
          <label>1. 여행지 사진을 올려주세요</label>
          <div
            role="button"
            tabIndex={0}
            className={`dropzone ${isDragActive ? 'drag-active' : ''}`}
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onDragEnter={handleDragOver}
            onDragLeave={handleDragLeave}
            onClick={() => inputRef.current && inputRef.current.click()}
            aria-label="사진 업로드 드롭존 - 클릭하거나 파일을 드래그하세요"
          >
            <input ref={inputRef} type="file" accept="image/*" onChange={handleImageChange} className="file-input" />
            <div className="drop-hint">파일을 끌어다 놓거나 클릭하여 업로드하세요</div>
            {imagePreview ? (
              <img src={imagePreview} alt="미리보기" className="image-preview" />
            ) : (
              <div className="drop-placeholder">미리보기가 여기에 표시됩니다</div>
            )}
          </div>
        </div>

        {/* 2. 텍스트 입력 */}
        <div className="input-group">
          <label>2. 지금 가장 땡기는 음식은?</label>
          <input 
            type="text" 
            placeholder="예: 분위기 좋은 오션뷰 카페, 매콤한 해물라면" 
            value={foodText}
            onChange={(e) => setFoodText(e.target.value)}
            className="input-field"
          />
        </div>

        {/* 3. 제출 버튼 */}
        <button type="submit" disabled={isLoading} className="submit-btn" aria-live="polite">
          {isLoading ? "AI가 열심히 분석 중입니다... 🧠" : "완벽한 코스 추천받기 ✨"}
        </button>
      </form>

      {/* 로딩 스켈레톤 */}
      {isLoading && (
        <div className="result-skeleton" aria-hidden="true">
          <div className="skeleton map-skel" />
          <div className="skeleton-grid">
            <div className="skeleton card-skel" />
            <div className="skeleton card-skel" />
          </div>
        </div>
      )}
      {/* 상세보기 모달 */}
      {modalOpen && modalData && (
        <div className="modal-overlay" onClick={(e) => { if (e.target.className.includes('modal-overlay')) closeModal(); }}>
          <div className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
            <div className="modal-header">
              <h3 id="modal-title">{modalData.name}</h3>
              <button ref={closeBtnRef} className="modal-close-btn" onClick={closeModal} aria-label="모달 닫기">✕</button>
            </div>
            <div className="modal-body">
              {modalData.image && <img src={modalData.image} alt={modalData.name} className="modal-img" />}
              <p className="modal-desc">{modalData.desc}</p>
              {modalData.contact && (
                <div className="info-row">
                  <strong>연락처:</strong>
                  <div>
                    <div><a href={`tel:${modalData.contact.phone.replace(/[^0-9+]/g, '')}`}>{modalData.contact.phone}</a></div>
                    <div>{modalData.contact.address}</div>
                    {modalData.contact.website && <div><a href={modalData.contact.website} target="_blank" rel="noreferrer">웹사이트</a></div>}
                  </div>
                </div>
              )}
              {modalData.reviews && (
                <div className="reviews">
                  <strong>리뷰</strong>
                  <ul className="review-list">
                    {modalData.reviews.map((r, i) => (
                      <li key={i}><span className="review-user">{r.user}</span> <span className="review-rating">{Array(r.rating).fill('⭐').join('')}</span><div className="review-text">{r.text}</div></li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
            <div className="modal-actions">
              <a className="btn primary" href={`https://www.google.com/maps/dir/?api=1&destination=${modalData.lat},${modalData.lng}`} target="_blank" rel="noreferrer">길찾기</a>
              {modalData.contact && modalData.contact.phone && <a className="btn ghost" href={`tel:${modalData.contact.phone.replace(/[^0-9+]/g, '')}`}>전화걸기</a>}
            </div>
          </div>
        </div>
      )}

      {/* 결과 화면 */}
      {result && !isLoading && (
        <div className="result-container">
          <h2 className="location-title">📍 분석 결과: {result.location.name}</h2>
          
          {/* 🌟 지도가 표시되는 영역 */}
          <div className="map-container">
            {/* React Leaflet 지도 컴포넌트 */}
            <MapContainer center={[result.location.lat, result.location.lng]} zoom={13} scrollWheelZoom={false}>
                {/* 오픈스트리트맵 타일 사용 */}
                <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />
                {/* 중심지(해수욕장) 마커 */}
                <Marker position={[result.location.lat, result.location.lng]}>
                  <Popup>여기가 사진 속 장소입니다!</Popup>
                </Marker>
                {/* 맛집 마커들 */}
                {result.restaurants.map((place, idx) => (
                    <Marker key={`res-${idx}`} position={[place.lat, place.lng]}>
                         <Popup>🍽️ {place.name}</Popup>
                    </Marker>
                ))}
            </MapContainer>
          </div>

          <div className="recommendations-grid">
            {/* 추천 맛집 섹션 */}
            <div className="recommendation-section">
              <h3>🍽️ 추천 맛집</h3>
              {result.restaurants.map((place, index) => (
                <React.Fragment key={index}>
                  {/* 기존 맛집 카드 */}
                  <div className="place-card" role="group" aria-label={`맛집 ${place.name}`}>
                    {place.image && <img src={place.image} alt={place.name} className="place-img" />}
                    <div>
                      <span className="place-name">{place.name}</span>
                      <span className="place-desc">{place.desc}</span>
                      <div className="card-actions">
                        <button className="btn primary" onClick={() => openModal({ ...place, type: 'restaurant' })}>상세보기</button>
                        <a className="btn ghost" href={`https://www.google.com/maps/dir/?api=1&destination=$${place.lat},${place.lng}`} target="_blank" rel="noreferrer">길찾기</a>
                      </div>
                    </div>
                  </div>

                  {/* 🌟 여기에 스폰서(광고) 카드 추가: 첫 번째 맛집 바로 뒤에 1번만 노출 */}
                  {index === 0 && (
                    <div className="place-card sponsored-card" role="group" aria-label="스폰서 광고" style={{ backgroundColor: '#f8fafc', border: '1px solid #cbd5e1' }}>
                      <div>
                        {/* 스폰서 뱃지 */}
                        <div style={{ display: 'inline-block', fontSize: '0.75rem', fontWeight: 'bold', color: '#fff', backgroundColor: '#94a3b8', padding: '2px 8px', borderRadius: '4px', marginBottom: '8px' }}>
                          Ad (스폰서)
                        </div>
                        <span className="place-name">창원 그랜드 머큐어 앰배서더 호텔 🏨</span>
                        <span className="place-desc">창원시청 도보 5분, 여행의 피로를 푸는 완벽한 호캉스 특가! (현재 15% 할인 중)</span>
                        <div className="card-actions">
                          <a className="btn primary" href="https://www.google.com" target="_blank" rel="noreferrer" style={{ backgroundColor: '#0f172a', borderColor: '#0f172a' }}>
                            특가 예약하기
                          </a>
                        </div>
                      </div>
                    </div>
                  )}
                </React.Fragment>
              ))}
            </div>

            {/* 광고 영역 */}
            <div className="ad-container">
              <ins className="adsbygoogle" style={{
                display: 'block',
                width: '100%',
                height: 'auto'
              }} data-ad-client="ca-pub-6316436077223485" data-ad-slot="" data-ad-format="auto" data-full-width-responsive="true"></ins>
            </div>

            {/* 추천 관광지 섹션 */}
            <div className="recommendation-section">
              <h3>🗺️ 근처 관광지</h3>
              {result.touristSpots.map((spot, index) => (
                <div key={index} className="place-card tourist" role="group" aria-label={`관광지 ${spot.name}`}>
                  {spot.image && <img src={spot.image} alt={spot.name} className="place-img" />}
                  <div>
                    <span className="place-name">{spot.name}</span>
                    <span className="place-desc">{spot.desc}</span>
                    <div className="card-actions">
                      <button className="btn primary" onClick={() => openModal({ ...spot, type: 'spot' })}>상세보기</button>
                      <a className="btn ghost" href={`https://www.google.com/maps/dir/?api=1&destination=${spot.lat},${spot.lng}`} target="_blank" rel="noreferrer">길찾기</a>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
      {toast && (
        <div className={`toast ${toast.type}`} role="status" aria-live="polite">
          {toast.text}
        </div>
      )}
    </div>
  );
}

export default App;