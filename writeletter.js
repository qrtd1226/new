const today = new Date();

const year = today.getFullYear();
const month = today.getMonth() + 1;
const day = today.getDate();

document.querySelector(".day-box").textContent =
    `${year}.${month}.${day}`;
  
const backButton = document.querySelector(".back-icon");

backButton.addEventListener("click", function() {
    history.back();
});

const toName = localStorage.getItem("toName");
const toAddress = localStorage.getItem("toAddress");

const fromName = localStorage.getItem("fromName");
const fromAddress = localStorage.getItem("fromAddress");

document.querySelector("#to-to").textContent =
    toName || "";

document.querySelector("#from-from").textContent =
    fromName || "";

    /* 공개 범위 불러오기 */
const letterVisibility = localStorage.getItem("letterVisibility");
const visibilityCircle = document.querySelector(".visibility-circle");

if (letterVisibility === "public") {
    visibilityCircle.classList.add("is-public");
    visibilityCircle.title = "Share all";
} else if (letterVisibility === "private") {
    visibilityCircle.classList.add("is-private");
    visibilityCircle.title = "Only me";
}
    



/* 사진 갤러리 설정 */
const PHOTO_CONFIG = {
    maxCount: 3,
    maxSide: 1600,
    quality: 0.82,
    swipeThreshold: 45
};

const photoBox = document.querySelector(".photo-box");
const photoInput = document.querySelector("#photo-upload");
const photoTrack = document.querySelector(".photo-track");
const photoPlaceholder = document.querySelector(".photo-placeholder");
const photoAddButton = document.querySelector(".photo-add-button");
const photoDots = document.querySelector(".photo-dots");

const photos = [];
let currentPhoto = 0;
let processingPhotos = false;

/* 사진 선택 창 열기 */
function openPhotoPicker() {
    if (processingPhotos) return;
    photoInput.click();
}

photoPlaceholder.addEventListener("click", openPhotoPicker);
photoAddButton.addEventListener("click", openPhotoPicker);


/* 큰 사진 자동 축소 및 압축 */
async function preparePhoto(file) {
    const originalUrl = URL.createObjectURL(file);

    try {
        const image = new Image();
        image.src = originalUrl;
        await image.decode();

        const scale = Math.min(
            1,
            PHOTO_CONFIG.maxSide /
                Math.max(image.naturalWidth, image.naturalHeight)
        );

        const canvas = document.createElement("canvas");

        canvas.width = Math.max(
            1,
            Math.round(image.naturalWidth * scale)
        );

        canvas.height = Math.max(
            1,
            Math.round(image.naturalHeight * scale)
        );

        const context = canvas.getContext("2d");

        if (!context) {
            throw new Error("이미지 처리 불가");
        }

        context.fillStyle = "#ffffff";
        context.fillRect(0, 0, canvas.width, canvas.height);

        context.drawImage(
            image,
            0,
            0,
            canvas.width,
            canvas.height
        );

        const blob = await new Promise(resolve => {
            canvas.toBlob(
                resolve,
                "image/jpeg",
                PHOTO_CONFIG.quality
            );
        });

        if (!blob) {
            throw new Error("사진 압축 실패");
        }

        URL.revokeObjectURL(originalUrl);

        return {
            url: URL.createObjectURL(blob),
            blob
        };

    } catch (error) {
        // 압축에 실패하면 원본으로 표시 시도
        console.warn("원본 사진으로 표시 시도:", error);

        return {
            url: originalUrl,
            blob: file
        };
    }
}


/* 현재 사진 위치와 점 표시 */
function updatePhotoPosition() {
    photoTrack.scrollTo({
        left: currentPhoto * photoTrack.clientWidth,
        behavior: "instant"
    });

    [...photoDots.children].forEach((dot, index) => {
        dot.classList.toggle("active", index === currentPhoto);
    });
}


/* 사진 스크롤 민감도 */
const WHEEL_SENSITIVITY = 0.01;

/* 사진 스크롤 */
photoBox.addEventListener("wheel", function(event) {

    if (photos.length < 2) return;

    // 좌우 스크롤은 브라우저에서 직접 처리
    if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) {
        return;
    }

    event.preventDefault();

    let delta = event.deltaY;

    if (event.deltaMode === 1) {
        delta *= 16;
    } else if (event.deltaMode === 2) {
        delta *= photoTrack.clientWidth;
    }

    const distance = Math.max(
        -photoTrack.clientWidth,
        Math.min(
            photoTrack.clientWidth,
            delta * WHEEL_SENSITIVITY
        )
    );

    photoTrack.scrollBy({
        left: distance,
        behavior: "auto"
    });

}, { passive: false });


/* 스크롤 위치에 따라 사진 번호 갱신 */
photoTrack.addEventListener("scroll", function() {

    if (!photoTrack.clientWidth) return;

    currentPhoto = Math.round(
        photoTrack.scrollLeft / photoTrack.clientWidth
    );

    [...photoDots.children].forEach((dot, index) => {
        dot.classList.toggle(
            "active",
            index === currentPhoto
        );
    });

}, { passive: true });


/* 사진 목록 화면 갱신 */
function renderPhotos() {
    photoTrack.replaceChildren();
    photoDots.replaceChildren();

    photos.forEach((photo, index) => {
        const image = document.createElement("img");

        image.src = photo.url;
        image.alt = `선택한 사진 ${index + 1}`;
        image.draggable = false;

        photoTrack.appendChild(image);

        const dot = document.createElement("span");
        dot.className = "photo-dot";

        photoDots.appendChild(dot);
    });

    const hasPhotos = photos.length > 0;

    photoPlaceholder.style.display =
        hasPhotos ? "none" : "block";

    photoAddButton.style.display =
        hasPhotos ? "flex" : "none";

    const isFull = photos.length >= PHOTO_CONFIG.maxCount;

    photoAddButton.textContent = isFull ? "↻" : "+";
    photoAddButton.setAttribute(
        "aria-label",
        isFull ? "현재 사진 교체" : "사진 추가"
    );

    updatePhotoPosition();
}


/* 사용자가 사진을 선택했을 때 */
photoInput.addEventListener("change", async function() {
    const selectedFiles = [...photoInput.files];

    // 동일한 사진을 다시 선택할 수 있도록 초기화
    photoInput.value = "";

    if (!selectedFiles.length || processingPhotos) return;

    const wasFull = photos.length >= PHOTO_CONFIG.maxCount;

    const remaining = wasFull
        ? 1
        : PHOTO_CONFIG.maxCount - photos.length;

    const filesToAdd = selectedFiles.slice(0, remaining);

    processingPhotos = true;

    try {
        for (const file of filesToAdd) {
            if (
                !file.type.startsWith("image/") &&
                !/\.(heic|heif)$/i.test(file.name)
            ) {
                continue;
            }

            const photo = await preparePhoto(file);

            if (wasFull) {
                URL.revokeObjectURL(photos[currentPhoto].url);
                photos[currentPhoto] = photo;
            } else {
                photos.push(photo);
                currentPhoto = photos.length - 1;
            }
        }

        renderPhotos();

        if (selectedFiles.length > remaining) {
            alert("사진은 최대 3장까지만 선택할 수 있어요.");
        }

    } catch (error) {
        console.error("사진 처리 오류:", error);
        alert("사진을 처리하지 못했어요.");
    } finally {
        processingPhotos = false;
    }
});


/* 좌우 스와이프 */
let swipeStart = null;

photoBox.addEventListener("pointerdown", function(event) {
    if (
        photos.length < 2 ||
        event.target.closest("button")
    ) {
        return;
    }

    swipeStart = {
        id: event.pointerId,
        x: event.clientX,
        y: event.clientY
    };
});

photoBox.addEventListener("pointerup", function(event) {
    if (
        !swipeStart ||
        swipeStart.id !== event.pointerId
    ) {
        return;
    }

    const distanceX = event.clientX - swipeStart.x;
    const distanceY = event.clientY - swipeStart.y;

    swipeStart = null;

    if (
        Math.abs(distanceX) < PHOTO_CONFIG.swipeThreshold ||
        Math.abs(distanceX) <= Math.abs(distanceY)
    ) {
        return;
    }

    if (distanceX < 0) {
        currentPhoto = Math.min(
            currentPhoto + 1,
            photos.length - 1
        );
    } else {
        currentPhoto = Math.max(
            currentPhoto - 1,
            0
        );
    }

    updatePhotoPosition();
});

photoBox.addEventListener("pointercancel", function() {
    swipeStart = null;
});


/* 페이지 종료 시 임시 사진 URL 정리 */
window.addEventListener("pagehide", function() {
    photos.forEach(photo => {
        URL.revokeObjectURL(photo.url);
    });
});

/* 이전 페이지에서 선택한 주소 불러오기 */
const letterLocation = JSON.parse(
    localStorage.getItem("letterLocation") || "null"
);

const letterAddress = document.querySelector("#letter-address");
const addressBox = document.querySelector(".address-box");

if (letterLocation?.address) {

    const fullAddress = [
        letterLocation.address,
        letterLocation.detailAddress
    ].filter(Boolean).join(" ");

    letterAddress.textContent = fullAddress;

} else {
    addressBox.style.display = "none";
}

/* 편지 봉인 및 저장 */

const sealButton = document.querySelector(".seal-box");

let savingLetter = false;

sealButton.addEventListener("click", async function() {

    console.log("SEAL LETTER 클릭됨");

    if (savingLetter || processingPhotos) return;

    const content = document.querySelector(".letter-line")
        .value.trim();

    if (!content) {
        alert("편지 내용을 작성해주세요.");
        return;
    }

    savingLetter = true;

    const originalText = sealButton.textContent;

    try {

        const location = JSON.parse(
            localStorage.getItem("letterLocation") || "null"
        );

        // 위치 정보 확인
        if (
            !location ||
            !Number.isFinite(location.longitude) ||
            !Number.isFinite(location.latitude) ||
            Math.abs(location.longitude) > 180 ||
            Math.abs(location.latitude) > 90
        ) {
            alert("저장할 위치를 먼저 선택해주세요.");
            return;
        }

        sealButton.textContent = "SAVING...";

        const { saveLetter } = await import("./letter-db.js");

        const visibility = localStorage.getItem(
    "letterVisibility"
);


            /* =================================
            타임캡슐 열람 기간 계산
            ================================= */

            // 선택한 열람 기간
            const savedUnlockDays = Number(
                localStorage.getItem("letterUnlockDays") ?? 0
            );

            const MAX_UNLOCK_DAYS = 365;

            const unlockDays =
                Number.isInteger(savedUnlockDays) &&
                savedUnlockDays >= 0
                    ? Math.min(savedUnlockDays, MAX_UNLOCK_DAYS)
                    : 0;


            // 작성 시각
            const createdAt = new Date();


            // 열람 가능 날짜
            const unlockAt = unlockDays === 0

                ? null

                : new Date(
                    createdAt.getTime() +
                    unlockDays * 24 * 60 * 60 * 1000
                ).toISOString();


            const letter = {

            id: crypto.randomUUID(),

            type : "letter",

            to: localStorage.getItem("toName") || "",

            from: localStorage.getItem("fromName") || "",

            content: content,

            address: location.address || "",

            detailAddress: location.detailAddress || "",

            longitude: location.longitude,

            latitude: location.latitude,

            visibility: visibility === "public"
                ? "public"
                : "private",

            createdAt: createdAt.toISOString(),

            // 타임캡슐 열람 기간
            unlockDays: unlockDays,

            // 열람 가능 날짜
            unlockAt: unlockAt,

            photos: photos.map(photo => photo.blob)
        };

            // 데이터베이스에 편지 저장
            await saveLetter(letter);

            // 열람 기간 설정 초기화
            localStorage.removeItem("letterUnlockDays");

            // 저장된 편지 위치로 지도 이동
            window.location.href =
                `mapmode.html?letter=${encodeURIComponent(letter.id)}`;

    } catch (error) {

        console.error("편지 저장 오류:", error);
        alert("편지를 저장하지 못했습니다.");

    } finally {

        savingLetter = false;
        sealButton.textContent = originalText;

    }
});