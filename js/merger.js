// PDF Merger Module
import { formatBytes } from '../main.js';
import { PDFDocument } from 'pdf-lib';

let pdfQueue = [];
let mergedBlob = null;

export function initMerger() {
  const dropzone = document.getElementById('merger-dropzone');
  const fileInput = document.getElementById('merger-file-input');
  const queueList = document.getElementById('pdf-queue-list');
  const emptyPlaceholder = document.getElementById('pdf-empty-placeholder');
  const pdfCountSpan = document.getElementById('pdf-count');
  
  const idleState = document.getElementById('pdf-idle-state');
  const processingState = document.getElementById('pdf-processing-state');
  const successState = document.getElementById('pdf-success-state');
  const successInfo = document.getElementById('pdf-success-info');
  
  const btnMerge = document.getElementById('btn-pdf-merge');
  const btnClear = document.getElementById('btn-pdf-clear');

  // 1. Drag & Drop Event Handlers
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
      handleFilesAdded(e.dataTransfer.files);
    }
  });

  fileInput.addEventListener('change', (e) => {
    if (e.target.files.length > 0) {
      handleFilesAdded(e.target.files);
    }
  });

  // 2. Queue actions
  btnMerge.addEventListener('click', mergePDFs);
  btnClear.addEventListener('click', clearQueue);

  // File adding handler
  function handleFilesAdded(files) {
    let addedCount = 0;
    
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      if (file.type !== 'application/pdf' && !file.name.endsWith('.pdf')) {
        continue;
      }
      
      // Add file to queue array
      const item = {
        id: `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`,
        file: file,
        name: file.name,
        size: file.size
      };
      pdfQueue.push(item);
      addedCount++;
    }
    
    if (addedCount > 0) {
      // Re-trigger idle state view if successful state was active
      resetMergeState();
      renderQueue();
    }
  }

  // Render Queue UI
  function renderQueue() {
    // Clear list items (keep only placeholder)
    const listChildren = Array.from(queueList.children);
    listChildren.forEach(child => {
      if (child !== emptyPlaceholder) {
        queueList.removeChild(child);
      }
    });

    pdfCountSpan.textContent = pdfQueue.length;

    if (pdfQueue.length === 0) {
      emptyPlaceholder.style.display = 'flex';
      btnMerge.disabled = true;
      return;
    }

    emptyPlaceholder.style.display = 'none';
    
    // Require at least 2 files to merge
    btnMerge.disabled = pdfQueue.length < 2;

    pdfQueue.forEach((item, index) => {
      const itemEl = document.createElement('div');
      itemEl.className = 'pdf-item';
      itemEl.innerHTML = `
        <div class="pdf-item-details">
          <div class="pdf-item-order" title="Merge position">${index + 1}</div>
          <div class="pdf-item-icon">
            <i class="lucide-file-text"></i>
          </div>
          <div class="pdf-item-info">
            <span class="pdf-item-name" title="${item.name}">${item.name}</span>
            <span class="pdf-item-size">${formatBytes(item.size)}</span>
          </div>
        </div>
        <div class="pdf-item-controls">
          <button class="btn-icon btn-move-first" title="Move to first" ${index === 0 ? 'disabled' : ''}>
            <i class="lucide-chevrons-up"></i>
          </button>
          <button class="btn-icon btn-move-up" title="Move Up" ${index === 0 ? 'disabled' : ''}>
            <i class="lucide-arrow-up"></i>
          </button>
          <button class="btn-icon btn-move-down" title="Move Down" ${index === pdfQueue.length - 1 ? 'disabled' : ''}>
            <i class="lucide-arrow-down"></i>
          </button>
          <button class="btn-icon btn-move-last" title="Move to last" ${index === pdfQueue.length - 1 ? 'disabled' : ''}>
            <i class="lucide-chevrons-down"></i>
          </button>
          <button class="btn-icon delete-btn btn-delete" title="Remove">
            <i class="lucide-trash-2"></i>
          </button>
        </div>
      `;

      // Event handlers for control buttons
      itemEl.querySelector('.btn-move-first').addEventListener('click', (e) => {
        e.stopPropagation();
        moveItemTo(index, 0);
      });

      itemEl.querySelector('.btn-move-up').addEventListener('click', (e) => {
        e.stopPropagation();
        moveItem(index, -1);
      });

      itemEl.querySelector('.btn-move-down').addEventListener('click', (e) => {
        e.stopPropagation();
        moveItem(index, 1);
      });

      itemEl.querySelector('.btn-move-last').addEventListener('click', (e) => {
        e.stopPropagation();
        moveItemTo(index, pdfQueue.length - 1);
      });

      itemEl.querySelector('.btn-delete').addEventListener('click', (e) => {
        e.stopPropagation();
        deleteItem(item.id);
      });

      queueList.appendChild(itemEl);
    });

    // Reinitialize icons rendered dynamically
    if (window.lucide) {
      window.lucide.createIcons();
    }
  }

  // Rearrange items
  function moveItem(index, direction) {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= pdfQueue.length) return;
    
    // Swap items
    const temp = pdfQueue[index];
    pdfQueue[index] = pdfQueue[targetIndex];
    pdfQueue[targetIndex] = temp;
    
    resetMergeState();
    renderQueue();
  }

  function moveItemTo(fromIndex, toIndex) {
    if (fromIndex === toIndex || fromIndex < 0 || toIndex < 0 || fromIndex >= pdfQueue.length || toIndex >= pdfQueue.length) {
      return;
    }

    const [item] = pdfQueue.splice(fromIndex, 1);
    pdfQueue.splice(toIndex, 0, item);

    resetMergeState();
    renderQueue();
  }

  // Delete single item
  function deleteItem(id) {
    pdfQueue = pdfQueue.filter(item => item.id !== id);
    resetMergeState();
    renderQueue();
  }

  // Core PDF Merging logic using pdf-lib
  async function mergePDFs() {
    if (pdfQueue.length < 2) return;
    
    // Update states views
    idleState.style.display = 'none';
    successState.style.display = 'none';
    processingState.style.display = 'block';
    
    btnMerge.disabled = true;
    btnClear.disabled = true;

    try {
      // 1. Create a fresh document
      const mergedPdf = await PDFDocument.create();
      
      // 2. Loop through documents
      for (const item of pdfQueue) {
        const arrayBuffer = await item.file.arrayBuffer();
        const srcPdf = await PDFDocument.load(arrayBuffer);
        
        // Copy pages
        const pageIndices = srcPdf.getPageIndices();
        const copiedPages = await mergedPdf.copyPages(srcPdf, pageIndices);
        
        // Add pages to target
        copiedPages.forEach((page) => mergedPdf.addPage(page));
      }
      
      // 3. Output files bytes
      const mergedPdfBytes = await mergedPdf.save();
      mergedBlob = new Blob([mergedPdfBytes], { type: 'application/pdf' });
      
      // 4. Update UI view states
      processingState.style.display = 'none';
      successState.style.display = 'block';
      successInfo.textContent = `Combined ${pdfQueue.length} files into 1 local PDF document.`;
      
      btnMerge.disabled = false;
      btnClear.disabled = false;

      // 5. Instantly download
      triggerDownload();

    } catch (error) {
      console.error('PDF merge failure:', error);
      alert('An error occurred while compiling your PDFs. Make sure your files are valid, unencrypted documents.');
      resetMergeState();
      renderQueue();
    }
  }

  function triggerDownload() {
    if (!mergedBlob) return;
    const downloadName = `merged_document_${Date.now()}.pdf`;
    
    const link = document.createElement('a');
    link.href = URL.createObjectURL(mergedBlob);
    link.download = downloadName;
    link.click();
    
    setTimeout(() => URL.revokeObjectURL(link.href), 100);
  }

  function resetMergeState() {
    mergedBlob = null;
    successState.style.display = 'none';
    processingState.style.display = 'none';
    idleState.style.display = 'block';
  }

  function clearQueue() {
    pdfQueue = [];
    fileInput.value = '';
    resetMergeState();
    renderQueue();
  }
}
