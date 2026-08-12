function updateClock() {
    document.getElementById("clock").innerText =
        new Date().toLocaleTimeString();
}

updateClock();
setInterval(updateClock, 1000);

const button = document.getElementById("compress");
const progressBar = document.getElementById("progress");
const progressText = document.getElementById("progress-text");
const output = document.getElementById("output");

button.addEventListener("click", async function () {
    const folder = await window.invoke("start-compression");

    if (!folder) {
        output.innerText = "No folder selected";
        return;
    }

    button.disabled = true;
    output.innerText = "Output: " + folder + ".zip";

    const timer = setInterval(async function () {
        const info = await window.invoke("get-compression-progress");

        if (!info) {
            return;
        }

        progressBar.value = info.percentage;
        progressText.innerText = info.percentage.toFixed(2) + "%";

        if (info.failed) {
            clearInterval(timer);
            output.innerText = "Error: " + info.error;
            button.disabled = false;
        }

        if (info.finished) {
            clearInterval(timer);
            progressBar.value = 100;
            progressText.innerText = "100% - Compression finished";
            button.disabled = false;
        }
    }, 500);
});
