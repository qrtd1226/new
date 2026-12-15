
import * as maplibregl from
    "https://unpkg.com/maplibre-gl@6.16.0/dist/maplibre-gl.mjs";

import { getAllLetters } from "./letter-db.js";

// MapTiler 설정
const MAP_CONFIG = {
    apiKey: "cp3TF6Ne4pxLvVAaE7iX",
    styleId: "backdrop-v4",
    center: [126.978, 37.566],
    mapZoom: 11,
    globeZoom: 0.7
};

const styleUrl =
    `https://api.maptiler.com/maps/${MAP_CONFIG.styleId}/style.json?key=${MAP_CONFIG.apiKey}`;

// 1. 실제 평면 지도
const flatMap = new maplibregl.Map({
    container: "map-view",
    style: styleUrl,
    center: MAP_CONFIG.center,
    zoom: MAP_CONFIG.mapZoom,
    attributionControl: true
});

// 2. 실제 3D 지구본
const globeMap = new maplibregl.Map({
    container: "globe-view",
    style: styleUrl,
    center: MAP_CONFIG.center,
    zoom: MAP_CONFIG.globeZoom,
    minZoom: MAP_CONFIG.globeZoom,
    attributionControl: true
});

// 지구본 투영 활성화
globeMap.on("style.load", () => {
    globeMap.setProjection({
        type: "globe"
    });
});

// 요소 크기가 변할 때 지도도 갱신
const mapBox = document.querySelector(".map-box");
const earth = document.querySelector(".earth");

const resizeObserver = new ResizeObserver(() => {
    flatMap.resize();
    globeMap.resize();
});

resizeObserver.observe(mapBox);
resizeObserver.observe(earth);

// 지도 오류 확인
flatMap.on("error", error => {
    console.error("평면 지도 오류:", error.error);
});

globeMap.on("error", error => {
    console.error("지구본 오류:", error.error);
});


/* =========================================
   지도 모드별 도시 및 국가 이름 자동 변경
========================================= */

const cityNameLabel = document.querySelector(".city-name");
const countryNameLabel = document.querySelector(".country-name");

// 모드별 이전 요청 관리
const locationRequests = new Map();

// 지도 중심 좌표로 지역 이름 조회
async function updateLocationName(map, label, mode) {
    if (!label) return;

    const center = map.getCenter();

    const longitude =
        ((center.lng + 180) % 360 + 360) % 360 - 180;

    const latitude = center.lat;

    // 이전 요청 취소
    locationRequests.get(mode)?.abort();

    const controller = new AbortController();
    locationRequests.set(mode, controller);

    const url = new URL(
        `https://api.maptiler.com/geocoding/${longitude},${latitude}.json`
    );

    url.searchParams.set("key", MAP_CONFIG.apiKey);
    url.searchParams.set("language", "ko");

    // 평면 지도는 도시, 지구본은 국가 조회
    const types = mode === "country"
        ? "country"
        : "municipality,region";

    url.searchParams.set("types", types);

    try {
        const response = await fetch(url, {
            signal: controller.signal
        });

        if (!response.ok) {
            throw new Error(
                `지역 이름 조회 실패: ${response.status}`
            );
        }

        const data = await response.json();

        if (controller.signal.aborted) return;

        // 모드별 검색 우선순위
        const priorities = mode === "country"
            ? ["country"]
            : ["municipality", "region"];

        const location = priorities
            .map(type =>
                data.features?.find(feature =>
                    feature.place_type?.includes(type)
                )
            )
            .find(Boolean);

        // 이름이 없으면 대시 표시
        label.textContent = location?.text || "—";

    } catch (error) {
        if (error.name === "AbortError") return;

        if (controller.signal.aborted) return;

        console.error("지역 이름 조회 오류:", error);
        label.textContent = "—";
    }
}

// 평면 지도: 도시 이름 표시
function updateCityName() {
    return updateLocationName(
        flatMap,
        cityNameLabel,
        "city"
    );
}

// 지구본: 국가 이름 표시
function updateCountryName() {
    return updateLocationName(
        globeMap,
        countryNameLabel,
        "country"
    );
}

// 처음 로딩되었을 때
flatMap.on("load", updateCityName);
globeMap.on("load", updateCountryName);

// 지도 이동이 끝났을 때
flatMap.on("moveend", updateCityName);
globeMap.on("moveend", updateCountryName);

// 지도 모드 전환 감지
const phoneElement = document.querySelector(".phone");

const modeObserver = new MutationObserver(() => {
    if (phoneElement.classList.contains("globe-mode")) {
        updateCountryName();
    } else {
        updateCityName();
    }
});

modeObserver.observe(phoneElement, {
    attributes: true,
    attributeFilter: ["class"]
});

/* 저장된 편지 지도 마커 */

const letterMarkers = [];
const bottleMarkers = [];


/* 지도별 편지 마커 생성 */

async function renderLetterMarkers(map, mode) {

    try {

        const isGlobe = mode === "globe";

        const markers = isGlobe
            ? bottleMarkers
            : letterMarkers;

        // 기존 마커 제거
        markers.forEach(marker => marker.remove());

        markers.length = 0;

        // 전체 편지 불러오기
        const allLetters = await getAllLetters();

        
        // 지도 모드에 따른 편지 분류
        const letters = allLetters.filter(letter => {

            // 위치 좌표가 없는 데이터 제외
            if (
                !Number.isFinite(letter.longitude) ||
                !Number.isFinite(letter.latitude)
            ) {
                return false;
            }

            // 받은 편지는 제외
            if (letter.direction === "received") {
                return false;
            }

            // 지구본: 물병 편지만
            if (isGlobe) {
                return letter.type === "bottle";
            }

            // 평면 지도: 일반 편지와 메모
            return letter.type === "letter" ||
                letter.type === undefined ||
                letter.type === "memo";

        });



        // 편지별 마커 생성
        letters.forEach(letter => {

            if (
                !Number.isFinite(letter.longitude) ||
                !Number.isFinite(letter.latitude)
            ) {
                return;
            }

            const markerElement =
                document.createElement("button");

            markerElement.type = "button";

            markerElement.className = isGlobe
                ? "bottle-marker"
                : "letter-marker";

            markerElement.setAttribute(
                "aria-label",
                isGlobe
                    ? "저장된 물병 편지 열기"
                    : "저장된 편지 열기"
            );


            // 마커 이미지
            const markerIcon =
                document.createElement("img");

            markerIcon.src = letter.type === "memo"
            ? "./icon/note-pen.svg"
            : "./icon/map-pin.svg";
            markerIcon.alt = "";

            markerElement.appendChild(markerIcon);


            // 마커 클릭 시 편지 열기
            markerElement.addEventListener(
                "click",
                function(event) {

                    event.stopPropagation();

                    const currentGlobeMode =
                        phoneElement.classList.contains(
                            "globe-mode"
                        );

                    if (currentGlobeMode !== isGlobe) {
                        return;
                    }

                    const pageMode = isGlobe
                        ? "&mode=globe"
                        : "";

                    const readPage = letter.type === "memo"
                        ? "readmemo.html"
                        : "readletter.html";

                    window.location.href =
                        `${readPage}?id=${encodeURIComponent(letter.id)}${pageMode}`;
                }
            );


            // 해당 지도에 마커 추가
            const marker = new maplibregl.Marker({
                element: markerElement,
                anchor: "bottom"
            })

                .setLngLat([
                    letter.longitude,
                    letter.latitude
                ])

                .addTo(map);

            markers.push(marker);

        });


        // 저장된 편지 위치로 이동
        const params = new URLSearchParams(
            window.location.search
        );

        const letterId = params.get("letter");

        const selectedLetter = letters.find(
            letter => letter.id === letterId
        );

        if (selectedLetter) {

    const moveToLetter = () => {

        map.resize();

        map.flyTo({

            center: [
                selectedLetter.longitude,
                selectedLetter.latitude
            ],

            zoom: isGlobe
                ? MAP_CONFIG.globeZoom
                : 16,

            duration: 1000

        });
    };

    if (isGlobe) {

        const globeElement =
            document.querySelector(".earth");

        // 화면 크기 변경 반영
        await new Promise(resolve => {
            requestAnimationFrame(resolve);
        });

        // 지구본 전환 애니메이션 종료 대기
        const animations = globeElement.getAnimations();

        await Promise.allSettled(
            animations.map(animation => animation.finished)
        );

        // 지구본 모드가 유지되는 경우 위치 이동
        if (phoneElement.classList.contains("globe-mode")) {
            moveToLetter();
        }

    } else {

        moveToLetter();

    }
}

    } catch (error) {

        console.error(
            "편지 마커 불러오기 오류:",
            error
        );

    }

}


// 평면 지도 — 일반 편지

flatMap.on("load", () => {

    renderLetterMarkers(flatMap, "flat");

});


// 지구본 지도 — 물병 편지

globeMap.on("load", () => {

    renderLetterMarkers(globeMap, "globe");

});


/* =========================================
   나의 발자취
========================================= */

const FOOTPRINT_CONFIG = {
    storageKey: "timeCapsuleHomeLocation",
    sourceId: "footprints-source",
    layerId: "footprints-layer",
    lineColor: "#36c85a"
};

let footprintsVisible = false;
let footprintsLoading = false;

const homeMarkers = new Map();

const emptyFootprints = {
    type: "FeatureCollection",
    features: []
};


// 1. 좌표 유효성 검사
function hasValidCoordinates(item) {
    return (
        Number.isFinite(item.longitude) &&
        Number.isFinite(item.latitude) &&
        Math.abs(item.longitude) <= 180 &&
        Math.abs(item.latitude) <= 90
    );
}


// 2. 거주지 등록 및 불러오기
async function getHomeLocation() {

    const saved = localStorage.getItem(
        FOOTPRINT_CONFIG.storageKey
    );

    if (saved) {
        const home = JSON.parse(saved);

        if (hasValidCoordinates(home)) {
            return home;
        }
    }

    const searchText = prompt(
        "나의 발자취 출발점이 될 거주 지역을 입력해주세요."
    );

    if (!searchText?.trim()) return null;

    const url = new URL(
        `https://api.maptiler.com/geocoding/${encodeURIComponent(searchText.trim())}.json`
    );

    url.searchParams.set("key", MAP_CONFIG.apiKey);
    url.searchParams.set("language", "ko");
    url.searchParams.set("limit", "1");

    const response = await fetch(url);

    if (!response.ok) {
        throw new Error("거주지 검색 실패");
    }

    const data = await response.json();
    const feature = data.features?.[0];

    const coordinates = feature?.center;

    if (!coordinates) {
        throw new Error("거주지를 찾을 수 없습니다.");
    }

    const home = {
        longitude: Number(coordinates[0]),
        latitude: Number(coordinates[1]),
        label: feature.place_name || searchText.trim()
    };

    if (!hasValidCoordinates(home)) {
        throw new Error("거주지 좌표가 올바르지 않습니다.");
    }

    localStorage.setItem(
        FOOTPRINT_CONFIG.storageKey,
        JSON.stringify(home)
    );

    return home;
}


// 3. 지도별 편지 분류
function getFootprintRecords(allLetters, mode) {

    return allLetters.filter(letter => {

        if (!hasValidCoordinates(letter)) {
            return false;
        }

        if (letter.direction === "received") {
            return false;
        }

        if (mode === "globe") {
            return letter.type === "bottle";
        }

        return (
            letter.type === "letter" ||
            letter.type === undefined ||
            letter.type === "memo"
        );
    });
}


// 5. 초록색 연결선 레이어
function ensureFootprintLayer(map) {

    if (!map.getSource(FOOTPRINT_CONFIG.sourceId)) {

        map.addSource(FOOTPRINT_CONFIG.sourceId, {
            type: "geojson",
            data: emptyFootprints
        });
    }

    if (!map.getLayer(FOOTPRINT_CONFIG.layerId)) {

        map.addLayer({
            id: FOOTPRINT_CONFIG.layerId,
            type: "line",
            source: FOOTPRINT_CONFIG.sourceId,

            layout: {
                "line-cap": "round",
                "line-join": "round"
            },

            paint: {
                "line-color": FOOTPRINT_CONFIG.lineColor,
                "line-width": 2.5,
                "line-opacity": 0.9
            }
        });
    }
}


// 6. 거주지에서 편지 위치까지 연결
function createFootprintGeoJSON(home, records) {

    const features = records
        .filter(letter => {

            return (
                letter.longitude !== home.longitude ||
                letter.latitude !== home.latitude
            );

        })
        .map(letter => ({

            type: "Feature",

            properties: {
                id: letter.id,
                type: letter.type || "letter"
            },

            geometry: {
                type: "LineString",

                coordinates: [
                    [home.longitude, home.latitude],
                    [letter.longitude, letter.latitude]
                ]
            }
        }));

    return {
        type: "FeatureCollection",
        features
    };
}


// 7. 거주지 표시
function createHomeMarker(map, home) {

    const element = document.createElement("div");

    element.style.cssText = `
        width: 22px;
        height: 22px;
        border-radius: 50%;
        background: #20a94b;
        border: 3px solid white;
        box-shadow: 0 2px 8px rgba(0,0,0,0.3);
        cursor: pointer;
    `;

    const marker = new maplibregl.Marker({
        element,
        anchor: "center"
    })
        .setLngLat([
            home.longitude,
            home.latitude
        ])
        .addTo(map);

    return marker;
}


// 8. 지도에 발자취 표시
async function renderFootprints(map, home, records) {

    await waitForMapReady(map);

    ensureFootprintLayer(map);

    map.getSource(
        FOOTPRINT_CONFIG.sourceId
    ).setData(
        createFootprintGeoJSON(home, records)
    );

    const oldMarker = homeMarkers.get(map);

    if (oldMarker) {
        oldMarker.remove();
    }

    const marker = createHomeMarker(map, home);

    homeMarkers.set(map, marker);
}


// 9. 발자취 숨기기
function clearFootprints() {

    [flatMap, globeMap].forEach(map => {

        const source = map.getSource(
            FOOTPRINT_CONFIG.sourceId
        );

        if (source) {
            source.setData(emptyFootprints);
        }
    });

    homeMarkers.forEach(marker => {
        marker.remove();
    });

    homeMarkers.clear();
}


// 10. 나의 발자취 메뉴 찾기
const footprintMenu = [
    ...document.querySelectorAll(".expand-item")
].find(item => {

    return item.querySelector(
        'img[alt="나의 발자취"]'
    );
});


// 11. 메뉴 클릭 이벤트
if (footprintMenu) {

    footprintMenu.addEventListener("click", async function(event) {

        event.preventDefault();
        event.stopPropagation();

        phoneElement.classList.remove("menu-open");

        if (footprintsLoading) return;

        // 다시 누르면 발자취 숨기기
        if (footprintsVisible) {

            footprintsVisible = false;

            clearFootprints();

            return;
        }

        footprintsLoading = true;

        try {

            // 거주지 확인
            const home = await getHomeLocation();

            if (!home) return;

            // 저장된 편지 전체 불러오기
            const allLetters = await getAllLetters();

            // 평면 지도 데이터
            const flatRecords = getFootprintRecords(
                allLetters,
                "flat"
            );

            // 지구본 지도 데이터
            const globeRecords = getFootprintRecords(
                allLetters,
                "globe"
            );

            // 각 지도에 발자취 생성
            await Promise.all([

                renderFootprints(
                    flatMap,
                    home,
                    flatRecords
                ),

                renderFootprints(
                    globeMap,
                    home,
                    globeRecords
                )

            ]);

            footprintsVisible = true;

        } catch (error) {

            console.error("나의 발자취 오류:", error);

            clearFootprints();

            alert("나의 발자취를 표시하지 못했습니다.");

        } finally {

            footprintsLoading = false;

        }

    });
}

async function waitForMapReady(map) {

    if (map.isStyleLoaded()) return;

    await new Promise(resolve => {

        function checkStyle() {

            if (map.isStyleLoaded()) {

                map.off("styledata", checkStyle);
                map.off("idle", checkStyle);

                resolve();

            }
        }

        map.on("styledata", checkStyle);
        map.on("idle", checkStyle);

        checkStyle();

    });
}