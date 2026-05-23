// AI Background Remover Module
import { removeBackground } from '@imgly/background-removal';

let originalFile = null;
let outputBlob = null;

export function initBgRemover() {
  const dropzone = document.getElementById('bg-dropzone');
  const fileInput = document.getElementById('bg-file-input');
  const activeContainer = document.getElementById('bg-active-container');
  
  const loadingState = document.getElementById('bg-loading-state');
  const progressBar = document.getElementById('bg-progress-bar');
  const progressText = document.getElementById('bg-progress-text');
  
  const processingState = document.getElementById('bg-processing-state');
  const settingsCard = document.getElementById('bg-settings-card');
  
  const previewImg = document.getElementById('bg-preview-img');
  const previewPlaceholder = document.getElementById('bg-preview-placeholder');
  
  const btnDownload = document.getElementById('btn-bg-download');
  const btnReset = document.getElementById('btn-bg-reset');

  // 1. Drag & Drop Listeners
  dropzone.addEventListener('click', () => fileInput.click());
  
  dropzone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropzone.classList.add('dragover');
  });

  dropzone.addEventListener('dragleave', () => {
    dropzone.classList.remove('dragover');
  });

  dropzone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropzone.classList.remove('dragover');
    if (e.dataTransfer.files.length > 0) {
      handleImageSelected(e.dataTransfer.files[0]);
    }
  });

  fileInput.addEventListener('change', (e) => {
    if (e.target.files.length > 0) {
      handleImageSelected(e.target.files[0]);
    }
  });

  // 2. Action buttons
  btnDownload.addEventListener('click', () => {
    if (!outputBlob) return;
    
    const nameWithoutExt = originalFile.name.substring(0, originalFile.name.lastIndexOf('.')) || originalFile.name;
    const downloadName = `${nameWithoutExt}_no_bg.png`; // Output transparent is PNG
    
    const link = document.createElement('a');
    link.href = URL.createObjectURL(outputBlob);
    link.download = downloadName;
    link.click();
    
    setTimeout(() => URL.revokeObjectURL(link.href), 100);
  });

  btnReset.addEventListener('click', resetBgRemover);

  // Core selector handler
  async function handleImageSelected(file) {
    if (!file.type.startsWith('image/')) {
      alert('Selected file is not an image. Please drag and drop a valid image format.');
      return;
    }
    
    originalFile = file;
    
    // Show active layout panels and hide initial dropzone
    dropzone.style.display = 'none';
    activeContainer.style.display = 'flex';
    
    // Update preview UI state to waiting
    previewImg.style.display = 'none';
    previewPlaceholder.style.display = 'flex';
    
    btnDownload.disabled = true;

    try {
      showLoading(0, "Loading AI model...");

      // Execute background removal with progress tracking.
      const resultBlob = await removeBackground(file, {
        progress: (key, current, total) => {
          // Calculate loading percentage
          const percent = Math.round((current / total) * 100);
          showLoading(percent, `Downloading neural model data...`);
        }
      });
      
      // 3. Process complete! Update UI states
      outputBlob = resultBlob;
      
      loadingState.style.display = 'none';
      processingState.style.display = 'none';
      settingsCard.style.display = 'block';
      
      // Render cutout image
      const previewUrl = URL.createObjectURL(resultBlob);
      previewImg.src = previewUrl;
      previewPlaceholder.style.display = 'none';
      previewImg.style.display = 'block';
      
      btnDownload.disabled = false;

    } catch (err) {
      console.error("AI Background Removal failed:", err);
      alert("AI background isolation failed. Make sure your browser supports WebAssembly / WebGL and you have a stable network connection.");
      resetBgRemover();
    }
  }

  // Display loading progress screen
  function showLoading(percent, text) {
    processingState.style.display = 'none';
    settingsCard.style.display = 'none';
    loadingState.style.display = 'flex';
    
    progressBar.style.width = `${percent}%`;
    progressText.textContent = `${text} (${percent}%)`;
    
    // If download reaches 100% but is not yet returned, it shifts to model inference execution
    if (percent >= 100) {
      setTimeout(() => {
        if (outputBlob === null) {
          loadingState.style.display = 'none';
          processingState.style.display = 'flex';
        }
      }, 500);
    }
  }

  function resetBgRemover() {
    originalFile = null;
    outputBlob = null;
    
    fileInput.value = '';
    previewImg.src = '';
    previewImg.style.display = 'none';
    previewPlaceholder.style.display = 'flex';
    
    loadingState.style.display = 'none';
    processingState.style.display = 'none';
    settingsCard.style.display = 'none';
    
    btnDownload.disabled = true;
    
    activeContainer.style.display = 'none';
    dropzone.style.display = 'flex';
  }
}
