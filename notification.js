
(function () {

    "use strict";

    /* =========================================
       1. 알림 시스템 설정
    ========================================= */

    const NOTIFICATION_CONFIG = {

        storageKey: "timeCapsuleNotifications",

        changeEvent: "notifications:changed",

        icons: {

            letter: "./icon/mail.svg",

            bottle: "./icon/pen-tool.svg",

            memory: "./icon/archive.svg",

            footprint: "./icon/footprints.svg"

        }

    };


    /* =========================================
       2. 저장된 알림 불러오기
    ========================================= */

    function getNotifications() {

        try {

            const saved = localStorage.getItem(
                NOTIFICATION_CONFIG.storageKey
            );

            const notifications = JSON.parse(
                saved || "[]"
            );

            return Array.isArray(notifications)
                ? notifications
                : [];

        } catch (error) {

            console.error("알림 불러오기 오류:", error);

            return [];

        }

    }


    /* =========================================
       3. 알림 저장
    ========================================= */

    function saveNotifications(notifications) {

        localStorage.setItem(

            NOTIFICATION_CONFIG.storageKey,

            JSON.stringify(notifications)

        );

        window.dispatchEvent(

            new Event(
                NOTIFICATION_CONFIG.changeEvent
            )

        );

    }


    /* =========================================
       4. 새로운 알림 생성
    ========================================= */

    function addNotification(data) {

        const notifications = getNotifications();

        const isSilent =

            data.type === "memory" ||

            data.type === "footprint" ||

            data.priority === "silent";


        const notification = {

            id: data.id || crypto.randomUUID(),

            type: data.type,

            title: data.title,

            description: data.description || "",

            priority: isSilent
                ? "silent"
                : "important",

            read: false,

            createdAt: new Date().toISOString()

        };


        // 동일한 알림 중복 생성 방지

        if (

            notifications.some(
                item => item.id === notification.id
            )

        ) {

            return;

        }


        notifications.unshift(notification);

        saveNotifications(notifications);

        return notification;

    }


    /* =========================================
       5. 개별 알림 읽음 처리
    ========================================= */

    function markAsRead(id) {

        const notifications = getNotifications();

        const updated = notifications.map(item => {

            if (item.id === id) {

                return {

                    ...item,

                    read: true

                };

            }

            return item;

        });

        saveNotifications(updated);

    }


    /* =========================================
       6. 모든 알림 읽음 처리
    ========================================= */

    function markAllAsRead() {

        const notifications = getNotifications();

        const updated = notifications.map(item => ({

            ...item,

            read: true

        }));

        saveNotifications(updated);

    }


    /* =========================================
       7. 읽지 않은 중요 알림 확인
    ========================================= */

    function hasImportantUnread() {

        return getNotifications().some(item => {

            return (

                item.read === false &&

                item.priority === "important"

            );

        });

    }


    /* =========================================
       8. 지도 빨간색 표시 업데이트
    ========================================= */

    function updateNotificationIndicators() {

        const phone = document.querySelector(".phone");

        if (!phone) return;

        const hasUnread = hasImportantUnread();

        phone.classList.toggle(

            "has-important-notification",

            hasUnread

        );

    }


    /* =========================================
       9. 알림 발생 시간 표시
    ========================================= */

    function formatNotificationTime(dateValue) {

        const date = new Date(dateValue);

        if (Number.isNaN(date.getTime())) {

            return "";

        }

        const elapsed = Math.max(

            0,

            Date.now() - date.getTime()

        );

        const minutes = Math.floor(elapsed / 60000);

        const hours = Math.floor(minutes / 60);

        const days = Math.floor(hours / 24);


        if (minutes < 1) {

            return "방금 전";

        }

        if (minutes < 60) {

            return `${minutes}분 전`;

        }

        if (hours < 24) {

            return `${hours}시간 전`;

        }

        if (days < 7) {

            return `${days}일 전`;

        }

        return new Intl.DateTimeFormat("ko-KR", {

            timeZone: "Asia/Seoul",

            year: "numeric",

            month: "long",

            day: "numeric"

        }).format(date);

    }


    /* =========================================
       10. 알림 분류 상태
    ========================================= */

    let currentTab = "all";


    function getFilteredNotifications() {

        const notifications = getNotifications();

        if (currentTab === "all") {

            return notifications;

        }

        if (currentTab === "memory") {

            return notifications.filter(item => {

                return (

                    item.type === "memory" ||

                    item.type === "footprint"

                );

            });

        }

        return notifications.filter(item => {

            return item.type === currentTab;

        });

    }


    /* =========================================
       11. 알림 카드 생성
    ========================================= */

    function createNotificationCard(item) {

        const card = document.createElement("button");

        card.type = "button";

        card.className = "notification-card";

        card.classList.toggle("is-read", item.read);


        // 왼쪽 아이콘 영역

        const iconBox = document.createElement("div");

        iconBox.className = "notification-card-icon";

        const icon = document.createElement("img");

        icon.src =

            NOTIFICATION_CONFIG.icons[item.type] ||

            "./icon/bell.svg";

        icon.alt = "";

        iconBox.appendChild(icon);


        // 알림 내용 영역

        const info = document.createElement("div");

        info.className = "notification-info";


        // 알림 제목

        const title = document.createElement("div");

        title.className = "notification-title";

        title.textContent = item.title;


        // 알림 설명

        const description = document.createElement("div");

        description.className =
            "notification-description";

        description.textContent = item.description;


        // 알림 시간

        const time = document.createElement("div");

        time.className = "notification-time";

        time.textContent = formatNotificationTime(

            item.createdAt

        );


        // 빨간색 표시

        const dot = document.createElement("span");

        dot.className = "notification-dot";


        // 카드 구성

        info.append(title, description, time);

        card.append(iconBox, info, dot);


        // 알림 클릭 시 읽음 처리

        card.addEventListener("click", function () {

            markAsRead(item.id);

        });

        return card;

    }


    /* =========================================
       12. 알림 목록 화면 갱신
    ========================================= */

    function renderNotifications() {

        const notificationList = document.querySelector(
            ".notification-list"
        );

        // 지도 화면에서는 목록 생성하지 않음

        if (!notificationList) return;


        const emptyState = document.querySelector(
            ".notification-empty"
        );

        const unreadCount = document.querySelector(
            ".unread-count"
        );

        const readAllButton = document.querySelector(
            ".read-all-button"
        );


        const notifications = getFilteredNotifications();

        const allNotifications = getNotifications();


        notifications.sort((a, b) => {

            return new Date(b.createdAt) -
                   new Date(a.createdAt);

        });


        notificationList.replaceChildren();

        notifications.forEach(item => {

            notificationList.appendChild(

                createNotificationCard(item)

            );

        });


        const unread = allNotifications.filter(

            item => !item.read

        ).length;


        unreadCount.textContent =

            `읽지 않은 알림 ${unread}개`;


        readAllButton.disabled = unread === 0;


        emptyState.hidden = notifications.length !== 0;

    }


    /* =========================================
       13. 상단 알림 메뉴 전환
    ========================================= */

    function initializeTabs() {

        const tabs = document.querySelectorAll(
            ".notification-tab"
        );

        const indicator = document.querySelector(
            ".tab-indicator"
        );

        tabs.forEach((tab, index) => {

            tab.addEventListener("click", function () {

                currentTab = tab.dataset.tab;

                tabs.forEach(item => {

                    item.classList.toggle(

                        "active",

                        item === tab

                    );

                });

                indicator.style.transform =

                    `translateX(${index * 100}%)`;

                renderNotifications();

            });

        });

    }


    /* =========================================
       14. 추억 알림 자동 생성
    ========================================= */

    function getKoreanDateParts(date) {

        const parts = new Intl.DateTimeFormat("ko-KR", {

            timeZone: "Asia/Seoul",

            year: "numeric",

            month: "2-digit",

            day: "2-digit"

        }).formatToParts(date);

        const getPart = type =>

            parts.find(part => part.type === type)?.value;

        return {

            year: Number(getPart("year")),

            month: Number(getPart("month")),

            day: Number(getPart("day"))

        };

    }


    async function generateMemoryNotifications() {

        try {

            const { getAllLetters } = await import(
                "./letter-db.js"
            );

            const letters = await getAllLetters();

            const today = getKoreanDateParts(new Date());

            letters.forEach(letter => {

                if (

                    !letter.createdAt ||

                    letter.direction === "received"

                ) {

                    return;

                }

                const date = new Date(letter.createdAt);

                if (Number.isNaN(date.getTime())) return;

                const savedDate = getKoreanDateParts(date);

                const years = today.year - savedDate.year;


                // 과거 같은 월, 같은 날짜의 기록

                if (

                    years < 1 ||

                    today.month !== savedDate.month ||

                    today.day !== savedDate.day

                ) {

                    return;

                }


                const location =

                    letter.city ||

                    letter.address ||

                    "소중한 장소";


                const recordName =

                    letter.type === "memo"
                        ? "메모"
                        : "편지";


                addNotification({

                    id: `memory-${letter.id}-${today.year}`,

                    type: "memory",

                    priority: "silent",

                    title: `${years}년 전 오늘의 추억`,

                    description:

                        `${location}에 남긴 ${recordName}를 다시 만나보세요.`

                });

            });

        } catch (error) {

            console.error("추억 알림 생성 오류:", error);

        }

    }


    /* =========================================
       15. 알림창 실행
    ========================================= */

    function initializeNotificationPage() {

        const notificationList = document.querySelector(
            ".notification-list"
        );

        if (!notificationList) return;


        const backButton = document.querySelector(
            ".back-icon"
        );

        const readAllButton = document.querySelector(
            ".read-all-button"
        );


        // 원래 지도 모드로 복귀

        backButton.addEventListener("click", function () {

            const params = new URLSearchParams(
                window.location.search
            );

            const mode = params.get("mode");

            window.location.href = mode === "globe"

                ? "mapmode.html?mode=globe"

                : "mapmode.html";

        });


        // 모두 읽기

        readAllButton.addEventListener(

            "click",

            markAllAsRead

        );


        initializeTabs();

        renderNotifications();

        generateMemoryNotifications();

    }


    /* =========================================
       16. 알림 상태 변경 감지
    ========================================= */

    function refreshNotificationUI() {

        updateNotificationIndicators();

        renderNotifications();

    }


    window.addEventListener(

        NOTIFICATION_CONFIG.changeEvent,

        refreshNotificationUI

    );


    // 다른 탭에서 알림이 변경된 경우

    window.addEventListener("storage", function (event) {

        if (

            event.key === NOTIFICATION_CONFIG.storageKey ||

            event.key === null

        ) {

            refreshNotificationUI();

        }

    });


    // 이전 화면으로 돌아온 경우

    window.addEventListener(

        "pageshow",

        refreshNotificationUI

    );


    /* =========================================
       17. 외부에서 사용할 알림 기능
    ========================================= */

    window.NotificationManager = {

        add: addNotification,

        getAll: getNotifications,

        markAsRead,

        markAllAsRead,

        hasImportantUnread,

        refresh: refreshNotificationUI

    };


    /* 실행 */

    initializeNotificationPage();

    refreshNotificationUI();

})();
