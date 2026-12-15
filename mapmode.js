const letterButton = document.querySelector(".letter-icon");

letterButton.addEventListener("click", function() {
    window.location.href = "in.html";
});

const memoButtons = document.querySelectorAll(".note-icon");

memoButtons.forEach(button => {

    button.addEventListener("click", function(event) {

        event.stopPropagation();

        window.location.href = "readmemo.html";

    });

});

const bottleButton = document.querySelector(".pen-icon");

bottleButton.addEventListener("click", function() {
    window.location.href = "sea.html";
});


const historyButton = document.querySelector(".history-icon");
historyButton.addEventListener("click", function() {
    window.location.href = "history.html";
});

// 원과 네모 위치 교환
const phone = document.querySelector(".phone");
const mapBox = document.querySelector(".map-box");
const earth = document.querySelector(".earth");

// 부모인 phone을 기준으로 위치 계산
const phoneRect = phone.getBoundingClientRect();

function getPosition(element) {
    const rect = element.getBoundingClientRect();

    return {
        left: rect.left - phoneRect.left,
        top: rect.top - phoneRect.top,
        width: rect.width,
        height: rect.height
    };
}

// 원래 위치와 크기 저장
const mapOriginal = getPosition(mapBox);
const earthOriginal = getPosition(earth);

// map-box 내부 요소들을 phone으로 이동
// 기존 화면 위치는 그대로 유지

const children = [...mapBox.children]
    .filter(element =>
        element.id !== "map-view" &&
        !element.classList.contains("map-icon")
    );


children.forEach(element => {
    const pos = getPosition(element);

    phone.appendChild(element);

    element.style.left = `${pos.left}px`;
    element.style.top = `${pos.top}px`;
});

// 원과 네모의 위치 및 크기 설정
function setBox(element, position) {
    element.style.left = `${position.left}px`;
    element.style.top = `${position.top}px`;
    element.style.width = `${position.width}px`;
    element.style.height = `${position.height}px`;
}

// 클릭 시 변경 상태
let swapped = false;


function swapToEarth() {
    if (swapped) return;

    swapped = true;
    phone.classList.add("globe-mode");

    // 초록색 원 확대
    setBox(earth, {
    ...mapOriginal,
    top: mapOriginal.top + 35,
    height: mapOriginal.width
    });

    // 회색 네모 축소
    setBox(mapBox, earthOriginal);
    mapBox.style.borderRadius = "8px";
}

function swapToMap() {
    if (!swapped) return;

    swapped = false;
    phone.classList.remove("globe-mode");

    // 회색 네모 확대
    setBox(mapBox, mapOriginal);
    mapBox.style.borderRadius = "32px";

    // 초록색 원 축소
    setBox(earth, earthOriginal);
}

// 작은 초록색 원 클릭 → 초록색 확대
earth.addEventListener("click", swapToEarth);

// 작은 회색 네모 클릭 → 회색 네모 확대
mapBox.addEventListener("click", swapToMap);

// 확장 메뉴 및 플러스 버튼
const expandMenu = document.querySelector(".expand-menu");
const plusButtons = document.querySelectorAll(".circle-plus-icon");

// 플러스 버튼 클릭 시 확장 메뉴 열기 및 닫기
plusButtons.forEach(button => {
    button.addEventListener("click", function(event) {
        event.stopPropagation();

        const nav = button.parentElement;

        // 하단 메뉴를 기준으로 확장 메뉴 위치 계산
        const navRect = nav.getBoundingClientRect();
        const parentRect = phone.getBoundingClientRect();

        // 기존 bottom 좌표 제거
        expandMenu.style.bottom = "auto";

        // 하단 메뉴 바로 위에 배치
        expandMenu.style.top = `${
            navRect.top - parentRect.top - expandMenu.offsetHeight - 12
        }px`;

        // 하단 메뉴의 가로 중심과 일치
        expandMenu.style.left = `${
            navRect.left - parentRect.left + navRect.width / 2
        }px`;

        // 메뉴 열기 및 닫기
        phone.classList.toggle("menu-open");
    });
});

// 확장 메뉴 외부 클릭 시 닫기
document.addEventListener("click", function(event) {
    if (
        !event.target.closest(".expand-menu") &&
        !event.target.closest(".circle-plus-icon")
    ) {
        phone.classList.remove("menu-open");
    }
});

/* 지도 모드 자동 전환 */

function initializeMapMode() {

    const mapParams = new URLSearchParams(
        window.location.search
    );

    const mode = mapParams.get("mode");

    if (mode === "globe") {
        swapToEarth();
    }
}

initializeMapMode();


/* =========================================
   알림 메뉴 클릭 이벤트
========================================= */

const notificationMenuItem = document.querySelector(

    ".notification-menu-item"

);

if (notificationMenuItem) {

    notificationMenuItem.addEventListener(

        "click",

        function (event) {

            event.stopPropagation();

            const isGlobe = phone.classList.contains(

                "globe-mode"

            );

            phone.classList.remove("menu-open");

            window.location.href = isGlobe

                ? "notification.html?mode=globe"

                : "notification.html";

        }

    );

}
