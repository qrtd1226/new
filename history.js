
import {
    getAllLetters,
    deleteLetter
} from "./letter-db.js";


const backButton = document.querySelector(".back-icon");

const selectItems = document.querySelectorAll(".select-item");

const selectIndicator = document.querySelector(".select-indicator");

const historyList = document.querySelector(".history-list");

const phone = document.querySelector(".phone");

const editButton = document.querySelector(".edit-button");

const deleteOverlay = document.querySelector(".delete-overlay");

const deleteTitle = document.querySelector(".delete-title");

const deleteDescription = document.querySelector(".delete-description");

const deleteItemName = document.querySelector(".delete-item-name");

const deleteCancel = document.querySelector(".delete-cancel");

const deleteConfirm = document.querySelector(".delete-confirm");


const selectionToolbar =
    document.querySelector(".selection-toolbar");

const selectedCount =
    document.querySelector(".selected-count");

const selectAllButton =
    document.querySelector(".select-all-button");

const bulkDeleteButton =
    document.querySelector(".bulk-delete-button");


const selectedIds = new Set();

let isEditing = false;

let pendingDelete = null;

let isDeleting = false;

let allLetters = [];


const params = new URLSearchParams(window.location.search);

const returnMode = params.get("mode");

let currentTab = params.get("tab") || "sent";



backButton.addEventListener("click", function() {

    if (isDeleting) return;

    window.location.href = returnMode === "globe"
        ? "mapmode.html?mode=globe"
        : "mapmode.html";

});


function getLetterTitle(letter) {

    const savedTitle = letter.title?.trim();

    if (savedTitle) {
        return savedTitle;
    }

    const content = (letter.content || "").trim();

    const firstLine = content.split(/\r?\n/)[0];

    return firstLine || "제목 없는 편지";

}


function formatDate(dateValue) {

    const date = new Date(dateValue);

    if (Number.isNaN(date.getTime())) {
        return "";
    }

    return new Intl.DateTimeFormat("ko-KR", {

        timeZone: "Asia/Seoul",

        month: "long",

        day: "numeric"

    }).format(date);

}


function getLocationName(letter) {

    return letter.city ||
           letter.country ||
           letter.address ||
           "위치 정보 없음";

}


/* ==============================
   8. 편지 분류
============================== */

function getFilteredLetters() {

    // 평면 지도 편지만 표시
    // 물병 편지는 제외

    const flatLetters = allLetters.filter(letter => {

        return letter.type === "letter" ||
               letter.type === undefined;

    });


    // 보낸 편지

    if (currentTab === "sent") {

        return flatLetters.filter(letter => {

            return letter.direction !== "received";

        });

    }


    // 받은 편지

    if (currentTab === "received") {

        return flatLetters.filter(letter => {

            return letter.direction === "received";

        });

    }


    // 메모장

    if (currentTab === "memo") {

        return allLetters.filter(item => {

            return item.type === "memo";

        });

    }

    return [];

}


/* ==============================
   9. 편지 카드 생성
============================== */

function createHistoryCard(letter) {

    const card = document.createElement("button");

    card.type = "button";

    card.className = "history-card";


    // 왼쪽 아이콘

    const icon = document.createElement("img");

    icon.className = "history-icon";

    icon.src = currentTab === "received"
        ? "./icon/mail.svg"
        : currentTab === "memo"
            ? "./icon/note-pen.svg"
            : "./icon/send.svg";

    icon.alt = "";


    // 제목 및 설명 영역

    const info = document.createElement("div");

    info.className = "history-info";


    // 편지 제목

    const title = document.createElement("div");

    title.className = "history-title";

    title.textContent = getLetterTitle(letter);


    // 지역 및 날짜

    const subtitle = document.createElement("div");

    subtitle.className = "history-subtitle";

    subtitle.textContent = [

        getLocationName(letter),

        formatDate(letter.createdAt)

    ].filter(Boolean).join(" · ");


    // 오른쪽 화살표

    const arrow = document.createElement("span");

    arrow.className = "history-arrow";


    // 요소 결합

    info.append(title, subtitle);

    card.append(icon, info, arrow);


    // 편지 카드 클릭

    card.addEventListener("click", function() {

        if (isDeleting) return;


        // 편집 중에는 선택 및 선택 해제

        if (isEditing) {

            toggleSelection(letter.id);

            return;

        }


        // 기본 상태에서는 편지 열람

        const readParams = new URLSearchParams({

            id: letter.id,

            source: "history",

            tab: currentTab

        });


        if (returnMode === "globe") {

            readParams.set("mode", "globe");

        }


        const readPage = letter.type === "memo"
        ? "readmemo.html"
        : "readletter.html";

        window.location.href =
        `${readPage}?${readParams.toString()}`;
    });


    // 편지 카드와 선택 버튼을 묶는 영역

    const wrapper = document.createElement("div");

    wrapper.className = "history-card-wrapper";


    // 기존 선택 상태 반영

    if (selectedIds.has(letter.id)) {

        wrapper.classList.add("selected");

    }


    // 원형 선택 버튼 생성

    const selectButton = document.createElement("button");

    selectButton.type = "button";

    selectButton.className = "history-select-button";

    selectButton.setAttribute("aria-label", "편지 선택");

    selectButton.setAttribute(
        "aria-pressed",
        String(selectedIds.has(letter.id))
    );


    // 체크 아이콘

    selectButton.innerHTML = `
        <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2.5"
            stroke-linecap="round"
            stroke-linejoin="round"
        >
            <path d="M5 12l5 5L20 7"/>
        </svg>
    `;


    // 선택 버튼 클릭

    selectButton.addEventListener("click", function(event) {

        event.stopPropagation();

        if (!isEditing || isDeleting) return;

        toggleSelection(letter.id);

    });


    // 카드와 선택 버튼 결합

    wrapper.append(card, selectButton);

    return wrapper;

}


/* ==============================
   10. 다중 선택 관리
============================== */

function toggleSelection(id) {

    if (!isEditing || isDeleting) return;


    // 이미 선택된 항목은 선택 해제

    if (selectedIds.has(id)) {

        selectedIds.delete(id);

    } else {

        selectedIds.add(id);

    }


    // 현재 스크롤 위치 유지

    const scrollPosition = historyList.scrollTop;


    // 목록 갱신

    renderHistory();


    // 스크롤 위치 복원

    historyList.scrollTop = scrollPosition;

}


/* ==============================
   11. 선택 개수 및 버튼 갱신
============================== */

function updateSelectionUI() {

    const count = selectedIds.size;


    // 선택 개수 표시

    selectedCount.textContent =
        `${count}개 선택됨`;


    // 삭제 버튼 활성화 및 비활성화

    bulkDeleteButton.disabled =
        count === 0 || isDeleting;


    // 삭제 버튼 글자 변경

    bulkDeleteButton.textContent =
        count > 0
            ? `선택한 ${count}개 삭제`
            : "선택 항목 삭제";


    // 현재 메뉴의 전체 항목

    const currentItems = getFilteredLetters();


    // 모든 항목이 선택되었는지 확인

    const allSelected =
        currentItems.length > 0 &&
        currentItems.every(item =>

            selectedIds.has(item.id)

        );


    // 전체 선택 / 전체 해제 전환

    selectAllButton.textContent =
        allSelected ? "전체 해제" : "전체 선택";


    selectAllButton.disabled =
        currentItems.length === 0 || isDeleting;

}


/* ==============================
   12. 전체 선택 및 전체 해제
============================== */

selectAllButton.addEventListener("click", function() {

    if (!isEditing || isDeleting) return;

    const currentItems = getFilteredLetters();


    const allSelected =
        currentItems.length > 0 &&
        currentItems.every(item =>

            selectedIds.has(item.id)

        );


    if (allSelected) {

        // 전체 선택 해제

        currentItems.forEach(item => {

            selectedIds.delete(item.id);

        });

    } else {

        // 전체 선택

        currentItems.forEach(item => {

            selectedIds.add(item.id);

        });

    }


    const scrollPosition = historyList.scrollTop;

    renderHistory();

    historyList.scrollTop = scrollPosition;

});


/* ==============================
   13. 편지 목록 갱신
============================== */

function renderHistory() {

    historyList.replaceChildren();

    const filteredLetters = getFilteredLetters();


    // 최근 작성한 편지부터 표시

    filteredLetters.sort((a, b) => {

        return new Date(b.createdAt) -
               new Date(a.createdAt);

    });


    // 편지 개수에 맞춰 자동 생성

    filteredLetters.forEach(letter => {

        const card = createHistoryCard(letter);

        historyList.appendChild(card);

    });


    // 선택 개수 및 버튼 상태 갱신

    updateSelectionUI();

}


/* ==============================
   14. 편집 모드
============================== */

function setEditMode(value) {

    isEditing = value;


    phone.classList.toggle(

        "edit-mode",

        isEditing

    );


    // 편집 / 완료 버튼 변경

    editButton.textContent =
        isEditing ? "완료" : "편집";


    // 편집 종료 시 선택 초기화

    if (!isEditing) {

        selectedIds.clear();

    }


    renderHistory();

}


/* 편집 버튼 클릭 */

editButton.addEventListener("click", function() {

    if (isDeleting) return;

    setEditMode(!isEditing);

});


/* ==============================
   15. 선택 항목 삭제 버튼
============================== */

bulkDeleteButton.addEventListener("click", function() {

    if (!isEditing || isDeleting) return;

    if (selectedIds.size === 0) return;


    // 현재 메뉴에서 선택한 항목만 가져오기

    const selectedItems = getFilteredLetters().filter(item => {

        return selectedIds.has(item.id);

    });


    if (selectedItems.length === 0) return;


    // 삭제 확인창 열기

    openDeleteModal(selectedItems);

});


/* ==============================
   16. 삭제 확인창 열기
============================== */

function openDeleteModal(items) {

    if (isDeleting || items.length === 0) return;


    // 삭제할 항목 저장

    pendingDelete = {

        items: items,

        tab: currentTab

    };


    // 삭제할 항목 개수 표시

    deleteItemName.textContent =
        `${items.length}개 항목`;


    // 받은 편지

    if (currentTab === "received") {

        deleteTitle.textContent =
            "받은 편지를 삭제하시겠습니까?";

        deleteDescription.textContent =
            "내 기록함에서만 삭제되며 상대방의 원본 편지는 유지됩니다.";

    }


    // 메모장

    else if (currentTab === "memo") {

        deleteTitle.textContent =
            "메모를 삭제하시겠습니까?";

        deleteDescription.textContent =
            "선택한 메모와 지구본 지도 마커가 삭제되어 복구할 수 없습니다.";

    }


    // 보낸 편지

    else {

        deleteTitle.textContent =
            "편지를 삭제하시겠습니까?";

        deleteDescription.textContent =
            "선택한 편지와 해당 지도 마커가 삭제되며 복구할 수 없습니다.";

    }


    deleteOverlay.hidden = false;

}


/* ==============================
   17. 삭제 확인창 닫기
============================== */

function closeDeleteModal() {

    if (isDeleting) return;

    deleteOverlay.hidden = true;

    pendingDelete = null;

}


/* 취소 버튼 */

deleteCancel.addEventListener("click", function() {

    closeDeleteModal();

});


/* 확인창 외부 클릭 시 닫기 */

deleteOverlay.addEventListener("click", function(event) {

    if (event.target === deleteOverlay) {

        closeDeleteModal();

    }

});


/* ==============================
   18. 선택 항목 일괄 삭제
============================== */

deleteConfirm.addEventListener("click", async function() {

    if (!pendingDelete || isDeleting) return;

    const { items, tab } = pendingDelete;

    isDeleting = true;

    deleteConfirm.disabled = true;

    deleteCancel.disabled = true;

    editButton.disabled = true;


    updateSelectionUI();


    try {

        // 삭제 대상 검증

        for (const item of items) {

            const isFlatLetter =
                item.type === "letter" ||
                item.type === undefined;


            // 보낸 편지 검증

            if (tab === "sent") {

                if (
                    !isFlatLetter ||
                    item.direction === "received"
                ) {

                    throw new Error(
                        "삭제할 수 없는 편지가 포함되어 있습니다."
                    );

                }

            }


            // 받은 편지 검증

            else if (tab === "received") {

                if (
                    !isFlatLetter ||
                    item.direction !== "received"
                ) {

                    throw new Error(
                        "받은 편지가 아닌 항목이 포함되어 있습니다."
                    );

                }

            }


            // 메모 검증

            else if (tab === "memo") {

                if (item.type !== "memo") {

                    throw new Error(
                        "메모가 아닌 항목이 포함되어 있습니다."
                    );

                }

            }


            // 잘못된 메뉴 검증

            else {

                throw new Error(
                    "잘못된 삭제 요청입니다."
                );

            }

        }


        // 선택한 항목 삭제

        for (const item of items) {

            await deleteLetter(item.id);


            // 삭제 성공한 항목 선택 해제

            selectedIds.delete(item.id);


            // 삭제 성공한 데이터 목록에서 제거

            allLetters = allLetters.filter(letter => {

                return letter.id !== item.id;

            });

        }


        // 선택 상태 초기화

        selectedIds.clear();


        // 데이터베이스에서 최신 데이터 불러오기

        allLetters = await getAllLetters();


    } catch (error) {

        console.error("일괄 삭제 오류:", error);

        alert(
            "삭제 또는 목록 갱신 중 오류가 발생했습니다. 남아 있는 항목을 확인해주세요."
        );


        // 일부 삭제되었을 가능성이 있으므로
        // 최신 데이터 다시 불러오기

        try {

            allLetters = await getAllLetters();

        } catch (refreshError) {

            console.error(
                "목록 갱신 오류:",
                refreshError
            );

        }


    } finally {

        // 선택 상태 초기화

        selectedIds.clear();


        // 삭제 진행 상태 종료

        isDeleting = false;


        // 버튼 활성화

        deleteConfirm.disabled = false;

        deleteCancel.disabled = false;

        editButton.disabled = false;


        // 삭제 확인창 닫기

        deleteOverlay.hidden = true;

        pendingDelete = null;


        // 최신 목록 표시

        renderHistory();

    }

});


/* ==============================
   19. 상단 메뉴 전환
============================== */

function changeTab(tab) {

    if (isDeleting) return;

    const items = [...selectItems];

    const selectedIndex = items.findIndex(item => {

        return item.dataset.tab === tab;

    });


    if (selectedIndex === -1) return;


    currentTab = tab;


    // 탭 변경 시 선택 초기화

    selectedIds.clear();


    // 메뉴 변경 시 편집 모드 종료

    setEditMode(false);


    // 삭제 확인창 닫기

    closeDeleteModal();


    // 흰색 선택 영역 이동

    selectIndicator.style.transform =
        `translateX(${selectedIndex * 100}%)`;


    // 현재 선택된 메뉴 표시

    selectItems.forEach(item => {

        item.classList.toggle(

            "active",

            item.dataset.tab === currentTab

        );

    });


    // 현재 메뉴를 URL에 반영

    const currentUrl = new URL(window.location.href);

    currentUrl.searchParams.set("tab", currentTab);

    window.history.replaceState(null, "", currentUrl);


    // 스크롤 초기화

    historyList.scrollTop = 0;

}


/* 메뉴 클릭 이벤트 */

selectItems.forEach(item => {

    item.addEventListener("click", function() {

        changeTab(item.dataset.tab);

    });

});


/* ==============================
   20. 데이터베이스에서 편지 불러오기
============================== */

async function loadHistory() {

    try {

        allLetters = await getAllLetters();


        const validTab = [...selectItems].some(item => {

            return item.dataset.tab === currentTab;

        });


        changeTab(validTab ? currentTab : "sent");


    } catch (error) {

        console.error("기록함 불러오기 오류:", error);

        alert("기록함을 불러오지 못했습니다.");

    }

}


/* ==============================
   21. 기록함 실행
============================== */

loadHistory();
