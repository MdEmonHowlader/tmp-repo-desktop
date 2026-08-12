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
const folderPicker = document.getElementById("folder-picker");

function makeCrcTable() {
    const table = new Uint32Array(256);

    for (let index = 0; index < 256; index++) {
        let value = index;
        for (let bit = 0; bit < 8; bit++) {
            value = (value & 1) ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
        }
        table[index] = value >>> 0;
    }

    return table;
}

const crcTable = makeCrcTable();

function crc32(bytes) {
    let crc = 0xffffffff;
    for (const byte of bytes) {
        crc = crcTable[(crc ^ byte) & 0xff] ^ (crc >>> 8);
    }
    return (crc ^ 0xffffffff) >>> 0;
}

function zipDate(date) {
    const year = Math.max(date.getFullYear(), 1980);
    return {
        time: (date.getHours() << 11) | (date.getMinutes() << 5) | (date.getSeconds() >> 1),
        date: ((year - 1980) << 9) | ((date.getMonth() + 1) << 5) | date.getDate()
    };
}

function zipFiles(files, onProgress) {
    const encoder = new TextEncoder();
    const chunks = [];
    const directory = [];
    let offset = 0;

    return files.reduce(async function (previous, file, index) {
        await previous;
        const data = new Uint8Array(await file.arrayBuffer());
        const name = encoder.encode(file.webkitRelativePath || file.name);
        const stamp = zipDate(new Date(file.lastModified));
        const checksum = crc32(data);
        const local = new ArrayBuffer(30 + name.length);
        const localView = new DataView(local);
        localView.setUint32(0, 0x04034b50, true);
        localView.setUint16(4, 20, true);
        localView.setUint16(6, 0x0800, true);
        localView.setUint16(10, stamp.time, true);
        localView.setUint16(12, stamp.date, true);
        localView.setUint32(14, checksum, true);
        localView.setUint32(18, data.length, true);
        localView.setUint32(22, data.length, true);
        localView.setUint16(26, name.length, true);
        new Uint8Array(local, 30).set(name);

        const central = new ArrayBuffer(46 + name.length);
        const centralView = new DataView(central);
        centralView.setUint32(0, 0x02014b50, true);
        centralView.setUint16(4, 20, true);
        centralView.setUint16(6, 20, true);
        centralView.setUint16(8, 0x0800, true);
        centralView.setUint16(12, stamp.time, true);
        centralView.setUint16(14, stamp.date, true);
        centralView.setUint32(16, checksum, true);
        centralView.setUint32(20, data.length, true);
        centralView.setUint32(24, data.length, true);
        centralView.setUint16(28, name.length, true);
        centralView.setUint32(42, offset, true);
        new Uint8Array(central, 46).set(name);

        chunks.push(local, data);
        directory.push(central);
        offset += local.byteLength + data.byteLength;
        onProgress(((index + 1) / files.length) * 100);
    }, Promise.resolve()).then(function () {
        const directorySize = directory.reduce((total, entry) => total + entry.byteLength, 0);
        const end = new ArrayBuffer(22);
        const endView = new DataView(end);
        endView.setUint32(0, 0x06054b50, true);
        endView.setUint16(8, files.length, true);
        endView.setUint16(10, files.length, true);
        endView.setUint32(12, directorySize, true);
        endView.setUint32(16, offset, true);
        return new Blob([...chunks, ...directory, end], { type: "application/zip" });
    });
}

async function compressBrowserFolder(files) {
    if (!files.length) {
        output.innerText = "No folder selected";
        return;
    }

    button.disabled = true;
    const folderName = (files[0].webkitRelativePath || "folder/").split("/")[0];
    output.innerText = "Creating " + folderName + ".zip...";

    try {
        const archive = await zipFiles(Array.from(files), function (percentage) {
            progressBar.value = percentage;
            progressText.innerText = percentage.toFixed(2) + "%";
        });
        const url = URL.createObjectURL(archive);
        const link = document.createElement("a");
        link.href = url;
        link.download = folderName + ".zip";
        link.click();
        setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
        output.innerText = folderName + ".zip downloaded";
        progressText.innerText = "100% - Compression finished";
    } catch (error) {
        output.innerText = "Error: " + error.message;
    } finally {
        button.disabled = false;
        folderPicker.value = "";
    }
}

folderPicker.addEventListener("change", function () {
    compressBrowserFolder(folderPicker.files);
});

button.addEventListener("click", async function () {
    if (!window.invoke) {
        folderPicker.click();
        return;
    }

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
