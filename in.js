const loginButton = document.querySelector(".continue-box");

/* =========================================
   타임캡슐 휠 피커
========================================= */

const timeSetting = document.querySelector(
    ".time-setting"
);

const timeSettingToggle = document.querySelector(
    ".time-setting-toggle"
);

const unlockDaysInput = document.querySelector(
    "#unlock-days-input"
);

const unlockDaysSummary = document.querySelector(
    "#unlock-days-summary"
);

const unlockDaysNumber = document.querySelector(
    "#unlock-days-number"
);

const unlockDaysWheel = document.querySelector(
    "#unlock-days-wheel"
);

const unlockDaysPanel = document.querySelector(
    ".unlock-days-panel"
);


/* =========================================
   휠 피커 설정
========================================= */

const WHEEL_CONFIG = {

    maxDays: 365,

    wheelInterval: 100,

    snapDelay: 120

};


// CSS에서 숫자 한 칸의 높이를 가져옴

const WHEEL_ITEM_HEIGHT = parseFloat(

    getComputedStyle(unlockDaysPanel)
        .getPropertyValue("--wheel-item-height")

);


/* 이전 선택값 불러오기 */

const savedDays = Number(
    localStorage.getItem("letterUnlockDays") ?? 0
);

let selectedUnlockDays =
    Number.isInteger(savedDays) && savedDays >= 0
        ? Math.min(savedDays, WHEEL_CONFIG.maxDays)
        : 0;


let wheelScrollTimer = null;

let lastWheelTime = -Infinity;

let scrollFrame = null;

let previousActiveDays = new Set();

let programmaticScroll = false;


/* =========================================
   숫자 표시
========================================= */

function formatWheelText(days) {

    return days === 0
        ? "기한 없음"
        : `${days}일`;

}


function updateUnlockDaysDisplay() {

    unlockDaysInput.value =
        String(selectedUnlockDays);

    unlockDaysSummary.textContent =
        selectedUnlockDays === 0
            ? "기한 없음"
            : `${selectedUnlockDays}일 후`;

    unlockDaysNumber.textContent =
        formatWheelText(selectedUnlockDays);

}


/* =========================================
   날짜 숫자 생성
========================================= */

function createUnlockDaysWheel() {

    const fragment =
        document.createDocumentFragment();

    for (
        let day = 0;
        day <= WHEEL_CONFIG.maxDays;
        day++
    ) {

        const item = document.createElement("div");

        item.className = "wheel-item";

        item.dataset.days = String(day);

        item.textContent = formatWheelText(day);

        fragment.appendChild(item);

    }

    unlockDaysWheel.replaceChildren(fragment);

}


/* =========================================
   현재 숫자 주변만 스타일 변경
========================================= */

function updateWheelItemState() {

    previousActiveDays.forEach(day => {

        const item = unlockDaysWheel.children[day];

        if (!item) return;

        item.classList.remove(
            "is-active",
            "is-near",
            "is-mid"
        );

    });

    previousActiveDays.clear();


    for (let offset = -2; offset <= 2; offset++) {

        const day = selectedUnlockDays + offset;

        if (
            day < 0 ||
            day > WHEEL_CONFIG.maxDays
        ) {
            continue;
        }

        const item = unlockDaysWheel.children[day];

        if (!item) continue;


        const distance = Math.abs(offset);

        if (distance === 0) {

            item.classList.add("is-active");

        } else if (distance === 1) {

            item.classList.add("is-near");

        } else {

            item.classList.add("is-mid");

        }

        previousActiveDays.add(day);

    }

}


/* =========================================
   선택한 날짜로 이동
========================================= */

function scrollWheelToDay(day, behavior = "auto") {

    clearTimeout(wheelScrollTimer);

    selectedUnlockDays = Math.max(

        0,

        Math.min(WHEEL_CONFIG.maxDays, day)

    );

    updateUnlockDaysDisplay();

    updateWheelItemState();

    programmaticScroll = behavior === "smooth";

    unlockDaysWheel.scrollTo({

        top: selectedUnlockDays * WHEEL_ITEM_HEIGHT,

        behavior: behavior

    });

}


/* =========================================
   초기화
========================================= */

createUnlockDaysWheel();

scrollWheelToDay(selectedUnlockDays);


/* =========================================
   메뉴 열기 및 닫기
========================================= */

function closeUnlockDaysPanel() {

    clearTimeout(wheelScrollTimer);

    programmaticScroll = false;

    unlockDaysWheel.scrollTo({

        top: selectedUnlockDays * WHEEL_ITEM_HEIGHT,

        behavior: "auto"

    });

    timeSetting.classList.remove("is-open");

    timeSettingToggle.setAttribute(
        "aria-expanded",
        "false"
    );

}


timeSettingToggle.addEventListener(
    "click",
    function(event) {

        event.stopPropagation();

        if (timeSetting.classList.contains("is-open")) {

            closeUnlockDaysPanel();

            return;

        }

        timeSetting.classList.add("is-open");

        timeSettingToggle.setAttribute(
            "aria-expanded",
            "true"
        );

        requestAnimationFrame(() => {

            scrollWheelToDay(
                selectedUnlockDays,
                "auto"
            );

        });

    }
);


/* =========================================
   마우스 휠 감도 조절
========================================= */

unlockDaysWheel.addEventListener(
    "wheel",
    function(event) {

        event.preventDefault();

        if (event.deltaY === 0) return;

        const now = performance.now();

        if (
            now - lastWheelTime <
            WHEEL_CONFIG.wheelInterval
        ) {
            return;
        }

        lastWheelTime = now;


        const direction =
            event.deltaY > 0 ? 1 : -1;


        // 한 번의 허용된 입력에 하루 이동

        scrollWheelToDay(

            selectedUnlockDays + direction,

            "smooth"

        );

    },
    { passive: false }
);


/* =========================================
   터치 스크롤 시작
========================================= */

unlockDaysWheel.addEventListener(
    "pointerdown",
    function() {

        programmaticScroll = false;

        clearTimeout(wheelScrollTimer);

    }
);


/* =========================================
   스크롤 최적화
========================================= */

unlockDaysWheel.addEventListener(
    "scroll",
    function() {

        // 애니메이션 프레임마다 최대 한 번만 처리

        if (scrollFrame !== null) return;

        scrollFrame = requestAnimationFrame(() => {

            scrollFrame = null;


            // 코드로 이동 중이면 선택값 덮어쓰기 방지

            if (programmaticScroll) {

                const target =
                    selectedUnlockDays * WHEEL_ITEM_HEIGHT;

                if (
                    Math.abs(
                        unlockDaysWheel.scrollTop - target
                    ) < 1
                ) {

                    programmaticScroll = false;

                }

                return;

            }


            const closestDay = Math.max(

                0,

                Math.min(

                    WHEEL_CONFIG.maxDays,

                    Math.round(
                        unlockDaysWheel.scrollTop /
                        WHEEL_ITEM_HEIGHT
                    )

                )

            );


            if (selectedUnlockDays !== closestDay) {

                selectedUnlockDays = closestDay;

                updateUnlockDaysDisplay();

                updateWheelItemState();

            }


            clearTimeout(wheelScrollTimer);

            wheelScrollTimer = setTimeout(() => {

                const target =
                    selectedUnlockDays * WHEEL_ITEM_HEIGHT;

                if (
                    Math.abs(
                        unlockDaysWheel.scrollTop - target
                    ) > 1
                ) {

                    scrollWheelToDay(
                        selectedUnlockDays,
                        "smooth"
                    );

                }

            }, WHEEL_CONFIG.snapDelay);

        });

    },
    { passive: true }
);


/* =========================================
   숫자 직접 클릭
========================================= */

unlockDaysWheel.addEventListener(
    "click",
    function(event) {

        const item =
            event.target.closest(".wheel-item");

        if (!item) return;

        scrollWheelToDay(

            Number(item.dataset.days),

            "smooth"

        );

    }
);


/* =========================================
   바깥 클릭 시 메뉴 닫기
========================================= */

document.addEventListener(
    "click",
    function(event) {

        if (
            !timeSetting.contains(event.target) &&
            timeSetting.classList.contains("is-open")
        ) {

            closeUnlockDaysPanel();

        }

    }
);


/* =================================
   기존 continue 기능
================================= */

loginButton.addEventListener("click", function() {

    const unlockDays = Number(unlockDaysInput.value);

    if (
        !Number.isInteger(unlockDays) ||
        unlockDays < 0 ||
        unlockDays > WHEEL_CONFIG.maxDays
    ) {

        alert("열람 기간을 확인해주세요.");

        return;

    }

    const toName = document.querySelector("#to-name").value;

    const fromName = document.querySelector("#from-name").value;

    // 공개 범위 확인
    const isPrivate = document.querySelector(".share-toggle")
        .classList.contains("is-private");

    const visibility = isPrivate ? "private" : "public";

    // 기존 데이터 저장
    localStorage.setItem("toName", toName);

    localStorage.setItem("fromName", fromName);

    localStorage.setItem("letterVisibility", visibility);

    // 열람 기간 저장
    localStorage.setItem(
        "letterUnlockDays",
        String(unlockDays)
    );

    window.location.href = "writeletter.html";

});


const privacyOptions =
    document.querySelectorAll(".privacy-option");

privacyOptions.forEach(function(option) {

    option.addEventListener("click", function() {

        privacyOptions.forEach(function(item) {
            item.classList.remove("selected");
        });

        option.classList.add("selected");

    });

});

const backbutton = document.querySelector(".back-icon");
backbutton.addEventListener("click", function() {
    history.back();
});


const shareToggle = document.querySelector(".share-toggle");
const shareText = document.querySelector(".share-text");

if (shareToggle && shareText) {

    shareToggle.addEventListener("click", function() {

        const isPrivate =
            shareToggle.classList.toggle("is-private");

        shareText.classList.toggle("is-private", isPrivate);

        shareToggle.setAttribute(
            "aria-checked",
            String(isPrivate)
        );

    });

}
