const loginButton = document.querySelector(".continue-box");

loginButton.addEventListener("click", function() {

    const isPrivate = document.querySelector(".share-toggle")
        .classList.contains("is-private");

    const visibility = isPrivate ? "private" : "public";

    // 이전 편지 이름 삭제(디버깅sea html) 
    localStorage.removeItem("toName");
    localStorage.removeItem("fromName");

    localStorage.setItem("letterVisibility", visibility);

    window.location.href = "bottle.html";
});


// 뒤로가기
const backButton = document.querySelector(".back-icon");

backButton.addEventListener("click", function() {
    history.back();
});


// Share all / Only me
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


// 공개 범위 선택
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
