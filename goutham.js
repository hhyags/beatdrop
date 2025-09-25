// DOM Elements
const audioFileInput = document.getElementById('audioFile');
const uploadBtn = document.getElementById('uploadBtn');
const uploadedList = document.getElementById('uploadedList');
let uploadedBeats = []; // Keep uploaded beats in session

// On page load
document.addEventListener('DOMContentLoaded', function() {
    setupSmoothScrolling();
    setupUploadFunctionality();
    setupNavbarScrollEffect();
    setupDragAndDrop();
});

// --- Helpers ---
function prettyTypeFromFile(name, type) {
    const t = (type || '').toLowerCase();
    const ext = (name.split('.').pop() || '').toLowerCase();
    if (t.includes('mpeg') || ext === 'mp3') return 'MP3';
    if (t.includes('x-wav') || t.includes('wav') || ext === 'wav') return 'WAV';
    if (t.includes('ogg') || ext === 'ogg') return 'OGG';
    if (t.includes('aac') || ext === 'aac') return 'AAC';
    if (t.includes('mp4') || ext === 'm4a') return 'M4A';
    return (ext || 'AUDIO').toUpperCase();
}

function validateSingleFile(file) {
    const type = (file.type || '').toLowerCase();
    const ext = (file.name.split('.').pop() || '').toLowerCase();
    const allowedMime = new Set([
        'audio/mpeg','audio/mp3','audio/wav','audio/x-wav',
        'audio/ogg','audio/mp4','audio/aac'
    ]);
    const allowedExt = new Set(['mp3','wav','ogg','m4a','aac']);
    const maxSize = 10 * 1024 * 1024;
    return (allowedMime.has(type) || allowedExt.has(ext)) && file.size <= maxSize;
}

// --- UI Setup ---
function setupSmoothScrolling() {
    const navLinks = document.querySelectorAll('.nav-menu a[href^="#"]');
    navLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            const targetId = this.getAttribute('href');
            const targetSection = document.querySelector(targetId);
            if (targetSection) {
                targetSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
        });
    });
}
function setupUploadFunctionality() {
    uploadBtn.addEventListener('click', handleUpload);
    audioFileInput.addEventListener('change', handleFileSelection);
    audioFileInput.setAttribute('multiple', 'true');
}
function setupDragAndDrop() {
    const dropZone = document.querySelector('.drop-zone');
    ['dragenter','dragover','dragleave','drop'].forEach(eventName => {
        dropZone.addEventListener(eventName, preventDefaults, false);
    });
    function preventDefaults(e) { e.preventDefault(); e.stopPropagation(); }
    ['dragenter','dragover'].forEach(eventName => {
        dropZone.addEventListener(eventName, () => dropZone.classList.add('drag-over'), false);
    });
    ['dragleave','drop'].forEach(eventName => {
        dropZone.addEventListener(eventName, () => dropZone.classList.remove('drag-over'), false);
    });
    dropZone.addEventListener('drop', function(e) {
        handleMultipleFiles(Array.from(e.dataTransfer.files));
    }, false);
    dropZone.addEventListener('click', () => audioFileInput.click());
}
function handleFileSelection(e) {
    handleMultipleFiles(Array.from(e.target.files));
}
function handleMultipleFiles(files) {
    const validFiles = [];
    const invalidFiles = [];
    files.forEach(file => {
        if (validateSingleFile(file)) validFiles.push(file);
        else invalidFiles.push(file.name);
    });
    if (invalidFiles.length > 0) showNotification(`Invalid files: ${invalidFiles.join(', ')}`, 'warning');
    if (validFiles.length > 0) {
        uploadBtn.disabled = false;
        uploadBtn.textContent = `Upload ${validFiles.length} file(s)`;
        uploadBtn.validFiles = validFiles;
    }
}
function handleUpload() {
    const files = uploadBtn.validFiles || Array.from(audioFileInput.files);
    if (!files || files.length === 0) {
        showNotification('Please select audio files first', 'warning');
        return;
    }
    uploadBtn.textContent = 'Uploading...';
    uploadBtn.disabled = true;
    const progressContainer = createProgressContainer();
    files.forEach((file, index) => {
        processFileUpload(file, index, files.length, progressContainer);
    });
}
function createProgressContainer() {
    const container = document.createElement('div');
    container.className = 'upload-progress-container';
    container.innerHTML = `<h4>Upload Progress</h4><div class="progress-list"></div>`;
    document.querySelector('.upload-ui').appendChild(container);
    return container;
}
function processFileUpload(file, index, total, progressContainer) {
    const progressItem = document.createElement('div');
    progressItem.className = 'progress-item';
    progressItem.innerHTML = `
        <span class="file-name">${file.name}</span>
        <div class="progress-bar"><div class="progress-fill" style="width: 0%"></div></div>
        <span class="progress-status">Processing...</span>`;
    progressContainer.querySelector('.progress-list').appendChild(progressItem);
    let progress = 0;
    const progressBar = progressItem.querySelector('.progress-fill');
    const statusSpan = progressItem.querySelector('.progress-status');
    const progressInterval = setInterval(() => {
        progress += Math.random() * 30;
        if (progress >= 100) {
            progress = 100;
            clearInterval(progressInterval);
            completeFileUpload(file, progressItem, statusSpan);
            if (index === total - 1) finalizeUpload(progressContainer);
        }
        progressBar.style.width = progress + '%';
    }, 200);
}
function completeFileUpload(file, progressItem, statusSpan) {
    const fileURL = URL.createObjectURL(file);
    const audio = new Audio();
    audio.src = fileURL;
    audio.addEventListener('loadedmetadata', () => {
        const newBeat = {
            id: Date.now() + Math.random(),
            name: file.name.replace(/\.[^/.]+$/, ""),
            fileName: file.name,
            url: fileURL,
            uploadDate: new Date().toLocaleDateString(),
            duration: formatDuration(audio.duration),
            size: formatFileSize(file.size),
            type: file.type
        };
        uploadedBeats.push(newBeat);
        createEnhancedBeatCard(newBeat, uploadedList);
        statusSpan.textContent = '✓ Uploaded';
        statusSpan.style.color = '#4CAF50';
        progressItem.style.backgroundColor = '#f0f8f0';
    });
    audio.addEventListener('error', () => {
        statusSpan.textContent = '✗ Failed';
        statusSpan.style.color = '#f44336';
        progressItem.style.backgroundColor = '#fdf0f0';
    });
}
function finalizeUpload(progressContainer) {
    audioFileInput.value = '';
    uploadBtn.textContent = 'Upload';
    uploadBtn.disabled = true;
    uploadBtn.validFiles = null;
    showNotification(`Successfully uploaded beats!`, 'success');
    setTimeout(() => {
        if (progressContainer.parentElement) progressContainer.remove();
    }, 3000);
}
function formatDuration(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
}
function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024, sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}
function createEnhancedBeatCard(beat, container) {
    const beatCard = document.createElement('div');
    beatCard.className = 'beat-card enhanced-card';
    beatCard.setAttribute('data-beat-id', beat.id);
    beatCard.innerHTML = `
        <div class="beat-header">
            <h3>${beat.name}</h3>
            <span class="beat-type">${prettyTypeFromFile(beat.fileName, beat.type)}</span>
        </div>
        <div class="beat-metadata">
            <p class="beat-info">📅 ${beat.uploadDate} | ⏱️ ${beat.duration} | 📁 ${beat.size}</p>
        </div>
        <div class="audio-container">
            <audio controls preload="metadata">
                <source src="${beat.url}" type="${beat.type}">
                Your browser does not support the audio element.
            </audio>
        </div>
        <div class="beat-actions">
            <button class="action-btn download-btn" onclick="downloadBeat('${beat.url}', '${beat.fileName}')" title="Download">📥 Download</button>
            <button class="action-btn play-btn" onclick="togglePlayPause(${beat.id})" title="Play/Pause">▶️ Play</button>
            <button class="action-btn delete-btn" onclick="deleteBeat(${beat.id})" title="Delete">🗑️ Delete</button>
        </div>
        <div class="beat-waveform">
            <div class="waveform-placeholder">🎵 Audio waveform</div>
        </div>
    `;
    container.appendChild(beatCard);
    beatCard.style.opacity = '0';
    beatCard.style.transform = 'translateY(20px)';
    setTimeout(() => {
        beatCard.style.transition = 'all 0.3s ease';
        beatCard.style.opacity = '1';
        beatCard.style.transform = 'translateY(0)';
    }, 100);
}
function togglePlayPause(beatId) {
    const beatCard = document.querySelector(`[data-beat-id="${beatId}"]`);
    const audio = beatCard.querySelector('audio');
    const playBtn = beatCard.querySelector('.play-btn');
    if (audio.paused) {
        document.querySelectorAll('audio').forEach(a => { if (a !== audio) a.pause(); });
        document.querySelectorAll('.play-btn').forEach(btn => { btn.innerHTML = '▶️ Play'; });
        audio.play();
        playBtn.innerHTML = '⏸️ Pause';
    } else {
        audio.pause();
        playBtn.innerHTML = '▶️ Play';
    }
    audio.addEventListener('ended', () => { playBtn.innerHTML = '▶️ Play'; });
}
function downloadBeat(url, filename) {
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    showNotification('Download started!', 'info');
}
function deleteBeat(beatId) {
    if (confirm('Are you sure you want to delete this beat?')) {
        const beatCard = document.querySelector(`[data-beat-id="${beatId}"]`);
        if (beatCard) {
            const audio = beatCard.querySelector('audio');
            const src = audio?.currentSrc || audio?.src;
            if (src && src.startsWith('blob:')) {
                try { URL.revokeObjectURL(src); } catch (_) {}
            }
            beatCard.remove();
        }
        uploadedBeats = uploadedBeats.filter(beat => beat.id !== beatId);
        showNotification('Beat deleted successfully!', 'success');
    }
}
window.addEventListener('beforeunload', () => {
    document.querySelectorAll('#uploadedList audio').forEach(a => {
        const s = a.currentSrc || a.src;
        if (s && s.startsWith('blob:')) {
            try { URL.revokeObjectURL(s); } catch (_) {}
        }
    });
});
function setupNavbarScrollEffect() {
    window.addEventListener('scroll', function() {
        const navbar = document.querySelector('.navbar');
        if (window.scrollY > 100) {
            navbar.style.background = 'rgba(17, 17, 17, 0.95)';
            navbar.style.backdropFilter = 'blur(10px)';
        } else {
            navbar.style.background = '#111';
            navbar.style.backdropFilter = 'none';
        }
    });
}
// Accessible notification system
function showNotification(message, type = 'info') {
    const existing = document.querySelectorAll('.notification');
    existing.forEach(n => n.remove());
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.setAttribute('role', 'status');
    notification.setAttribute('aria-live', 'polite');
    notification.textContent = message;
    document.body.appendChild(notification);
    setTimeout(() => {
        notification.style.opacity = '1';
        notification.style.transform = 'translateY(0)';
    }, 100);
    setTimeout(() => {
        notification.style.opacity = '0';
        notification.style.transform = 'translateY(-20px)';
        setTimeout(() => { notification.parentElement && notification.remove(); }, 300);
    }, 3000);
}
window.addEventListener('error', function(e) {
    console.error('An error occurred:', e.error);
    showNotification('An error occurred. Please try again.', 'error');
});
