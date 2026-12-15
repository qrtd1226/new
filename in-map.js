import * as maplibregl from
    "https://unpkg.com/maplibre-gl@6.16.0/dist/maplibre-gl.mjs";

// API 키 설정
const API_KEY = "cp3TF6Ne4pxLvVAaE7iX";

// HTML 요소
const searchInput = document.querySelector(
    ".address-search-input"
);

const searchResults = document.querySelector(
    ".search-results"
);

const selectedAddress = document.querySelector(
    ".selected-address"
);

const detailAddress = document.querySelector(
    ".detail-address"
);

const searchIcon = document.querySelector(
    ".search-icon"
);

// 지도 생성
const map = new maplibregl.Map({
    container: "address-map",

    style: `https://api.maptiler.com/maps/streets-v4/style.json?key=${API_KEY}`,

    center: [0, 0],
    zoom: 1,

    interactive: false
});

// 선택한 위치 정보
let selectedLocation = null;
let marker = null;
let searchTimer = null;
let searchController = null;

// 검색 결과 영역 열기
function showResults() {
    searchResults.style.display = "block";
}

// 검색 결과 영역 닫기
function closeResults() {
    searchResults.style.display = "none";
}

// 검색 상태 표시
function showMessage(message) {
    searchResults.replaceChildren();

    const item = document.createElement("div");

    item.className = "search-result-item";
    item.textContent = message;

    searchResults.appendChild(item);

    showResults();
}

// 주소 검색 함수
async function searchAddress() {
    const query = searchInput.value.trim();

    if (searchController) {
        searchController.abort();
    }

    if (query.length < 2) {
        closeResults();
        return;
    }

    searchController = new AbortController();

    const signal = searchController.signal;

    const params = new URLSearchParams({
        key: API_KEY,
        language: "ko",
        limit: "5",
        autocomplete: "true"
    });

    const url =
        `https://api.maptiler.com/geocoding/` +
        `${encodeURIComponent(query)}.json?${params}`;

    try {
        const response = await fetch(url, {
            signal
        });

        if (!response.ok) {
            throw new Error(
                `API 오류: ${response.status}`
            );
        }

        const data = await response.json();

        if (signal.aborted) return;

        searchResults.replaceChildren();

        if (!data.features?.length) {
            showMessage("검색 결과가 없습니다.");
            return;
        }

        data.features.forEach(place => {
            const item = document.createElement("button");

            item.type = "button";
            item.className = "search-result-item";
            item.textContent = place.place_name;

            item.addEventListener("click", () => {
                selectAddress(place);
            });

            searchResults.appendChild(item);
        });

        showResults();

    } catch (error) {
        if (error.name === "AbortError") return;

        console.error(error);

        showMessage("주소 검색에 실패했습니다.");
    }
}

// 주소 선택
function selectAddress(place) {
    const [lng, lat] = place.center;

    selectedLocation = {
        address: place.place_name,
        longitude: lng,
        latitude: lat
    };

    searchInput.value = place.place_name;
    selectedAddress.textContent = place.place_name;

    detailAddress.value = "";

    // 선택한 위치로 지도 이동
    map.flyTo({
        center: [lng, lat],
        zoom: 16,
        duration: 800
    });

    // 기존 마커 제거
    if (marker) {
        marker.remove();
    }

    // 새로운 위치 마커 표시
    marker = new maplibregl.Marker({
        color: "#555555"
    })
        .setLngLat([lng, lat])
        .addTo(map);

    closeResults();
}

// 검색어 입력 시 자동 검색
searchInput.addEventListener("input", () => {
    clearTimeout(searchTimer);

    if (searchController) {
        searchController.abort();
    }

    selectedLocation = null;
    selectedAddress.textContent = "주소를 선택해주세요.";
    detailAddress.value = "";

    if (marker) {
        marker.remove();
        marker = null;
    }

    closeResults();

    searchTimer = setTimeout(searchAddress, 400);
});

// 엔터키 검색
searchInput.addEventListener("keydown", event => {
    if (event.key === "Enter" && !event.isComposing) {
        event.preventDefault();

        clearTimeout(searchTimer);
        searchAddress();
    }
});

// 돋보기 버튼 검색
searchIcon.addEventListener("click", () => {
    clearTimeout(searchTimer);
    searchAddress();
});

// 검색창 외부 클릭 시 닫기
document.addEventListener("click", event => {
    if (
        !event.target.closest(".search-bar") &&
        !event.target.closest(".search-results") &&
        !event.target.closest(".search-icon")
    ) {
        closeResults();
    }
});

// 다음 페이지로 주소 전달
const continueButton = document.querySelector(
    ".continue-box"
);

continueButton.addEventListener("click", event => {
    if (!selectedLocation) {
        event.stopImmediatePropagation();
        event.preventDefault();

        alert("주소를 검색하고 선택해주세요.");
        return;
    }

    const locationData = {
        ...selectedLocation,
        detailAddress: detailAddress.value.trim()
    };

    localStorage.setItem(
        "letterLocation",
        JSON.stringify(locationData)
    );

}, true);