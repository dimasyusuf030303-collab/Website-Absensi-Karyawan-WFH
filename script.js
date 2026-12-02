
const nama = document.getElementById("nama");
const nik = document.getElementById("nik");

const mulai = document.getElementById("mulai");
const batal = document.getElementById("batal");
const foto = document.getElementById("foto");

const video = document.getElementById("video");
const canvas = document.getElementById("canvas");
const preview = document.getElementById("preview");

const pesan = document.getElementById("pesan");
const hasilSuara = document.getElementById("hasilSuara");

let recognition;
let stream = null;
let verified = false;
let finished = false;

// Mengubah angka yang diucapkan menjadi angka digital
const angka = {
    "nol": "0",
    "kosong": "0",
    "satu": "1",
    "dua": "2",
    "tiga": "3",
    "empat": "4",
    "lima": "5",
    "enam": "6",
    "tujuh": "7",
    "delapan": "8",
    "sembilan": "9"
};

// Normalisasi suara
function convertNumber(text) {

    return text.toLowerCase()
        .replace(/[.,!?]/g, " ")
        .split(/\s+/)
        .map(word => angka[word] ?? word)
        .join("");
}

// Update status
function status(id, text, active) {

    document.getElementById(id).textContent = text;

    document.getElementById(id).style.color =
        active ? "#43dc99" : "#64748b";
}

// ==================================
// MULAI ABSENSI
// ==================================

mulai.addEventListener("click", function() {

    pesan.textContent = "";

    if (finished) return;

    const namaKaryawan = nama.value.trim();
    const nikKaryawan = nik.value.trim();

    if (!namaKaryawan || !nikKaryawan) {
        pesan.textContent = "Nama dan NIK wajib diisi!";
        return;
    }

    if (!/^\d{4,20}$/.test(nikKaryawan)) {
        pesan.textContent = "NIK harus terdiri dari 4-20 angka!";
        return;
    }

    const Speech =
        window.SpeechRecognition ||
        window.webkitSpeechRecognition;

    if (!Speech) {
        pesan.textContent =
            "Browser tidak mendukung pengenalan suara. Gunakan Chrome.";
        return;
    }

    recognition = new Speech();

    recognition.lang = "id-ID";
    recognition.continuous = true;
    recognition.interimResults = false;

    recognition.onstart = function() {

        status("micIcon", "●", true);

        document.getElementById("micText").textContent =
            "Aktif";

        hasilSuara.textContent =
            "Silakan ucapkan NIK satu per satu, lalu HADIR.";
    };

    recognition.onresult = function(event) {

        const transcript =
            event.results[event.results.length - 1][0].transcript;

        hasilSuara.textContent =
            "Suara terdeteksi: " + transcript;

        checkVoice(transcript);
    };

    recognition.onerror = function(event) {

        pesan.textContent =
            "Mikrofon/pengenalan suara bermasalah: " + event.error;
    };

    recognition.onend = function() {

        status("micIcon", "●", false);

        document.getElementById("micText").textContent =
            "Selesai";
    };

    try {

        recognition.start();

        mulai.disabled = true;
        batal.disabled = false;

    } catch(error) {

        pesan.textContent =
            "Gagal memulai mikrofon. Coba muat ulang halaman.";
    }

});

// ==================================
// VERIFIKASI SUARA
// ==================================

function checkVoice(transcript) {

    if (verified || finished) return;

    const spoken = transcript.toLowerCase();

    const expectedNIK = nik.value.trim();

    const spokenNIK = convertNumber(transcript)
        .replace(/[^0-9]/g, "");

    const hasHadir = /\bhadir\b/i.test(spoken);

    if (!hasHadir) {
        hasilSuara.textContent =
            "Belum terdengar kata HADIR. Silakan ulangi.";
        return;
    }

    if (spokenNIK !== expectedNIK) {

        hasilSuara.textContent =
            "NIK tidak cocok! Silakan ucapkan kembali.";

        return;
    }

    verified = true;

    status("voiceIcon", "●", true);

    document.getElementById("voiceText").textContent =
        "Berhasil";

    hasilSuara.textContent =
        "Verifikasi suara berhasil! Kamera sedang dinyalakan.";

    if (recognition) {
        recognition.stop();
    }

    openCamera();
}

// ==================================
// AKTIFKAN KAMERA
// ==================================

async function openCamera() {

    try {

        stream = await navigator.mediaDevices.getUserMedia({

            video: {
                facingMode: "user",
                width: 1280,
                height: 720
            },

            audio: false

        });

        video.srcObject = stream;

        await video.play();

        status("camIcon", "●", true);

        document.getElementById("camText").textContent =
            "Aktif";

        foto.disabled = false;

        hasilSuara.textContent =
            "Kamera aktif! Silakan ambil foto kehadiran.";

    } catch(error) {

        pesan.textContent =
            "Kamera tidak bisa dibuka. Periksa izin kamera.";

        verified = false;

        mulai.disabled = false;
        batal.disabled = true;

        stopCamera();
    }
}

// ==================================
// AMBIL FOTO
// ==================================

foto.addEventListener("click", function() {

    if (!verified || !stream || finished) return;

    if (!video.videoWidth) {
        pesan.textContent = "Kamera belum siap.";
        return;
    }

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    const context = canvas.getContext("2d");

    context.drawImage(
        video,
        0,
        0,
        canvas.width,
        canvas.height
    );

    const image = canvas.toDataURL("image/jpeg", 0.85);

    preview.src = image;
    preview.style.display = "block";

    const sekarang = new Date();

    const waktu = sekarang.toLocaleString("id-ID", {
        dateStyle: "full",
        timeStyle: "medium"
    });

    document.getElementById("dataNama").textContent =
        "Nama: " + nama.value;

    document.getElementById("dataNIK").textContent =
        "NIK: " + nik.value;

    document.getElementById("dataWaktu").textContent =
        "Waktu: " + waktu;

    document.getElementById("hasilAbsen").hidden = false;

    hasilSuara.textContent =
        "Foto berhasil diambil.";

    finished = true;

    foto.disabled = true;
    mulai.disabled = true;
    batal.disabled = true;

    stopCamera();

});

// ==================================
// MATIKAN KAMERA
// ==================================

function stopCamera() {

    if (stream) {

        stream.getTracks().forEach(track => {
            track.stop();
        });

        stream = null;
    }

    video.srcObject = null;

    status("camIcon", "●", false);

    document.getElementById("camText").textContent =
        "Mati";
}

// ==================================
// BATALKAN ABSENSI
// ==================================

batal.addEventListener("click", function() {

    if (recognition) {
        recognition.abort();
    }

    stopCamera();

    verified = false;

    foto.disabled = true;
    mulai.disabled = false;
    batal.disabled = true;

    status("micIcon", "●", false);
    status("voiceIcon", "●", false);

    document.getElementById("micText").textContent =
        "Menunggu";

    document.getElementById("voiceText").textContent =
        "Menunggu";

    hasilSuara.textContent =
        "Absensi dibatalkan.";

    pesan.textContent = "";

});
