import { getLetter } from "./letter-db.js";

// URL에서 편지 ID 가져오기
const params = new URLSearchParams(window.location.search);

const letterId = params.get("id");

// HTML 요소
const closeButton = document.querySelector(".close-letter");
const photoBox = document.querySelector(".photo-box");
const photoTrack = document.querySelector(".photo-track");
const photoDots = document.querySelector(".photo-dots");

/* =================================
   타임캡슐 잠금 기능
================================= */

// 한국 표준시 기준 날짜 표시
function formatUnlockDate(timestamp) {

    const parts = new Intl.DateTimeFormat("ko-KR", {

        timeZone: "Asia/Seoul",

        year: "numeric",
        month: "2-digit",
        day: "2-digit"

    }).formatToParts(new Date(timestamp));

    const getPart = type =>

        parts.find(part => part.type === type)?.value;

    return `${getPart("year")}.${getPart("month")}.${getPart("day")}`;

}


// 열람 기간이 남아 있을 때 표시
function showLockedLetter(unlockTimestamp) {

    // 편지 내용 숨기기
    const hiddenElements = [

        ".day-box",
        ".visibility-circle",
        ".address-box",
        ".to-text",
        ".letter-line",
        ".from-text",
        ".photo-box"

    ];


    hiddenElements.forEach(selector => {

        const element = document.querySelector(selector);

        if (element) {

            element.style.display = "none";

        }

    });


    // 남은 일수
    const remainingDays = Math.max(

        1,

        Math.ceil(
            (unlockTimestamp - Date.now()) /
            (24 * 60 * 60 * 1000)
        )

    );


    // 잠금 안내
    const message = document.createElement("div");

    message.className = "locked-letter-message";

    message.style.cssText = `

        position: absolute;

        left: 32px;
        top: 300px;

        width: 338px;
        min-height: 170px;

        box-sizing: border-box;

        padding: 25px;

        display: flex;
        flex-direction: column;

        justify-content: center;
        align-items: center;

        gap: 14px;

        background: #ffffff;

        border-radius: 24px;

        box-shadow: 0 4px 12px rgba(0,0,0,0.12);

        text-align: center;

    `;


    const title = document.createElement("div");

    title.textContent = "아직 열 수 없는 편지예요";

    title.style.fontSize = "18px";

    title.style.fontWeight = "600";


    const date = document.createElement("div");

    date.textContent =

        `${formatUnlockDate(unlockTimestamp)}부터 열 수 있어요.`;


    const remaining = document.createElement("div");

    remaining.textContent =

        `열람까지 ${remainingDays}일 남았어요.`;


    remaining.style.color = "#888888";


    message.append(title, date, remaining);


    document.querySelector(".phone").insertBefore(

        message,

        closeButton

    );

}

// 편지 닫기

closeButton.addEventListener("click", function() {

    const closeParams = new URLSearchParams(
        window.location.search
    );

    const source = closeParams.get("source");
    const tab = closeParams.get("tab");
    const mode = closeParams.get("mode");
    const id = closeParams.get("id");

    // 기록함에서 열었을 경우
    if (source === "history") {

        const historyParams = new URLSearchParams();

        historyParams.set("tab", tab || "sent");

        if (mode === "globe") {
            historyParams.set("mode", "globe");
        }

        window.location.href =
            `history.html?${historyParams.toString()}`;

        return;
    }

    // 지도에서 열었을 경우
    const mapParams = new URLSearchParams();

    if (id) {
        mapParams.set("letter", id);
    }

    if (mode === "globe") {
        mapParams.set("mode", "globe");
    }

    window.location.href =
        `mapmode.html?${mapParams.toString()}`;

});

// 저장된 편지 불러오기
async function loadLetter() {

    try {

        const letter = await getLetter(letterId);

        if (!letter) {
            throw new Error("편지를 찾을 수 없습니다.");
        }

        /* =================================
           타임캡슐 열람 가능 여부 확인
           ================================= */

            if (letter.type === "letter" && letter.unlockAt) {

                const unlockTimestamp = Date.parse(letter.unlockAt);


                if (

                    Number.isFinite(unlockTimestamp) &&

                    Date.now() < unlockTimestamp

                ) {

                    showLockedLetter(unlockTimestamp);

                    return;

                }

            }

        // 날짜 표시 (한국 표준시)
        const dateFormatter = new Intl.DateTimeFormat("ko-KR", {
            timeZone: "Asia/Seoul",
            year: "numeric",
            month: "2-digit",
            day: "2-digit"
        });

        const dateParts = dateFormatter.formatToParts(
            new Date(letter.createdAt)
        );

        const getDatePart = type =>
            dateParts.find(part => part.type === type)?.value;

        document.querySelector(".day-box").textContent =
            `${getDatePart("year")}.${getDatePart("month")}.${getDatePart("day")}`;

        // 받는 사람
        document.querySelector("#read-to").textContent =
            letter.to || "";

        // 보내는 사람
        document.querySelector("#read-from").textContent =
            letter.from || "";

        // 편지 내용
        document.querySelector("#read-content").value =
            letter.content || "";

        // 주소
        const fullAddress = [
            letter.address,
            letter.detailAddress
        ].filter(Boolean).join(" ");

        document.querySelector("#letter-address").textContent =
            fullAddress;

        if (!fullAddress) {
            document.querySelector(".address-box").style.display =
                "none";
        }

        // 공개 범위 표시
        const visibilityCircle = document.querySelector(
            ".visibility-circle"
        );

        const isPublic = letter.visibility === "public";

        visibilityCircle.classList.toggle(
            "is-public",
            isPublic
        );

        visibilityCircle.classList.toggle(
            "is-private",
            !isPublic
        );

        visibilityCircle.title =
            isPublic ? "Share all" : "Only me";

        // 사진 불러오기
        const savedPhotos = Array.isArray(letter.photos)
            ? letter.photos
            : [];

        savedPhotos.forEach((blob, index) => {

            const url = URL.createObjectURL(blob);

            photoUrls.push(url);

            const image = document.createElement("img");

            image.src = url;
            image.alt = `첨부 사진 ${index + 1}`;
            image.draggable = false;

            photoTrack.appendChild(image);

            const dot = document.createElement("span");

            dot.className = "photo-dot";

            dot.classList.toggle("active", index === 0);

            photoDots.appendChild(dot);
        });

        photoBox.hidden = savedPhotos.length === 0;

        photoDots.hidden = savedPhotos.length < 2;

    } catch (error) {

        console.error("편지 불러오기 오류:", error);

        alert("저장된 편지를 불러오지 못했습니다.");

        window.location.href = "mapmode.html";
    }
}

// 사진 슬라이드 위치 표시
photoTrack.addEventListener("scroll", function() {

    if (!photoTrack.clientWidth) return;

    const currentPhoto = Math.round(
        photoTrack.scrollLeft / photoTrack.clientWidth
    );

    [...photoDots.children].forEach((dot, index) => {

        dot.classList.toggle(
            "active",
            index === currentPhoto
        );

    });
});

// 마우스 휠로 사진 넘기기
photoTrack.addEventListener("wheel", function(event) {

    if (photoTrack.children.length < 2) return;

    if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) {
        return;
    }

    event.preventDefault();

    photoTrack.scrollBy({
        left: Math.sign(event.deltaY) * photoTrack.clientWidth,
        behavior: "smooth"
    });

}, { passive: false });

// 페이지 종료 시 사진 URL 정리
window.addEventListener("pagehide", function(event) {

    if (!event.persisted) {
        photoUrls.forEach(url => URL.revokeObjectURL(url));
    }

});

// 편지 불러오기 실행
loadLetter();