// Image Compressor Module
import { formatBytes } from '../main.js';

let originalFile = null;
let originalImage = null; // Image object in memory
let compressedBlob = null;

export function initCompressor() {
  const dropzone = document.getElementById('compressor-dropzone');
  const fileInput = document.getElementById('compressor-file-input');
  const activeContainer = document.getElementById('compressor-active-container');
  const qualitySlider = document.getElementById('compressor-quality');
  const scaleSlider = document.getElementById('compressor-scale');
  const formatSelect = document.getElementById('compressor-format');
  const qualityVal = document.getElementById('quality-val');
  const scaleVal = document.getElementById('scale-val');
  const origSizeSpan = document.getElementById('compressor-orig-size');
  const newSizeSpan = document.getElementById('compressor-new-size');
  const reductionSpan = document.getElementById('compressor-reduction-val');
  const previewImg = document.getElementById('compressor-preview-img');
  const btnDownload = document.getElementById('btn-compress-download');
  const btnReset = document.getElementById('btn-compress-reset');

  // 1. Drag & Drop Event Listeners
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

  // 2. Control adjustment listeners
  qualitySlider.addEventListener('input', () => {
    qualityVal.textContent = `${qualitySlider.value}%`;
    compressImage();
  });

  scaleSlider.addEventListener('input', () => {
    scaleVal.textContent = `${scaleSlider.value}%`;
    compressImage();
  });

  formatSelect.addEventListener('change', () => {
    compressImage();
  });

  // 3. Process Button Handlers
  btnDownload.addEventListener('click', () => {
    if (!compressedBlob) return;
    
    // Determine download filename extension
    const format = formatSelect.value;
    let ext = 'jpg';
    if (format === 'image/webp') ext = 'webp';
    if (format === 'image/png') ext = 'png';
    
    const nameWithoutExt = originalFile.name.substring(0, originalFile.name.lastIndexOf('.')) || originalFile.name;
    const downloadName = `${nameWithoutExt}_optimized.${ext}`;
    
    const link = document.createElement('a');
    link.href = URL.createObjectURL(compressedBlob);
    link.download = downloadName;
    link.click();
    
    // Clean up virtual url
    setTimeout(() => URL.revokeObjectURL(link.href), 100);
  });

  btnReset.addEventListener('click', resetCompressor);

  // Core selector handler
  function handleImageSelected(file) {
    if (!file.type.startsWith('image/')) {
      alert('Selected file is not an image. Please drag and drop a valid image format.');
      return;
    }
    
    originalFile = file;
    
    // Update stats
    origSizeSpan.textContent = formatBytes(file.size);
    
    const reader = new FileReader();
    reader.onload = (event) => {
      originalImage = new Image();
      originalImage.onload = () => {
        // Show active UI panels and hide dropzone
        dropzone.style.display = 'none';
        activeContainer.style.display = 'flex';
        
        // Auto-select initial format based on dropped type if supported
        if (file.type === 'image/png' || file.type === 'image/webp' || file.type === 'image/jpeg') {
          formatSelect.value = file.type;
        } else {
          formatSelect.value = 'image/jpeg'; // Fallback
        }
        
        // Run initial compression
        compressImage();
      };
      originalImage.src = event.target.result;
    };
    reader.readAsDataURL(file);
  }

  // Core compression engine
  function compressImage() {
    if (!originalImage) return;

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    
    // Calculate new dimensions
    const scale = scaleSlider.value / 100;
    const targetWidth = Math.max(1, Math.round(originalImage.width * scale));
    const targetHeight = Math.max(1, Math.round(originalImage.height * scale));
    
    canvas.width = targetWidth;
    canvas.height = targetHeight;
    
    // Draw scaled image
    ctx.drawImage(originalImage, 0, 0, targetWidth, targetHeight);
    
    // Compression format and quality
    const format = formatSelect.value;
    const quality = qualitySlider.value / 100;
    
    // Generate optimized blob
    canvas.toBlob((blob) => {
      if (!blob) return;
      
      compressedBlob = blob;
      
      // Update preview window
      const previewUrl = URL.createObjectURL(blob);
      previewImg.src = previewUrl;
      
      // Display optimized stats
      newSizeSpan.textContent = formatBytes(blob.size);
      
      const reduction = ((originalFile.size - blob.size) / originalFile.size) * 100;
      if (reduction > 0) {
        reductionSpan.textContent = `-${reduction.toFixed(1)}%`;
        reductionSpan.style.color = '#10b981'; // Green
      } else {
        reductionSpan.textContent = `+${Math.abs(reduction).toFixed(1)}%`;
        reductionSpan.style.color = '#ef4444'; // Red (if size increased, rare but possible with png-to-jpg conversions)
      }
    }, format, quality);
  }

  function resetCompressor() {
    originalFile = null;
    originalImage = null;
    compressedBlob = null;
    
    previewImg.src = '';
    fileInput.value = '';
    
    // Reset sliders
    qualitySlider.value = 80;
    scaleSlider.value = 100;
    qualityVal.textContent = '80%';
    scaleVal.textContent = '100%';
    
    activeContainer.style.display = 'none';
    dropzone.style.display = 'flex';
  }
}
