// File Converter Module
import { formatBytes } from '../main.js';
import { marked } from 'marked';

let sourceFile = null;
let fileCategory = ''; // 'image', 'data', 'markdown'
let fileSubtype = '';  // 'png', 'jpg', 'webp', 'svg', 'csv', 'json', 'md'

let convertedBlob = null;     // Stored blob for image downloads
let convertedText = '';       // Stored text for CSV/JSON/HTML copy and download
let sourceImage = null;       // In-memory image for transcoding

export function initConverter() {
  const dropzone = document.getElementById('converter-dropzone');
  const fileInput = document.getElementById('converter-file-input');
  const activeContainer = document.getElementById('converter-active-container');
  
  const statsName = document.getElementById('converter-input-name');
  const statsType = document.getElementById('converter-input-type');
  const statsSize = document.getElementById('converter-input-size');
  
  const optImage = document.getElementById('converter-settings-image');
  const optData = document.getElementById('converter-settings-data');
  const optMarkdown = document.getElementById('converter-settings-markdown');
  
  const selectImageTarget = document.getElementById('converter-image-target');
  const dataDirectionSpan = document.getElementById('converter-data-direction');
  
  const previewImgContainer = document.getElementById('converter-preview-image-container');
  const previewImg = document.getElementById('converter-preview-img');
  
  const previewCodeContainer = document.getElementById('converter-preview-code-container');
  const previewCodeBox = document.getElementById('converter-preview-code-box');
  const codeTitleLang = document.getElementById('code-preview-title-lang');
  const btnCopyCode = document.getElementById('btn-converter-code-copy');
  
  const previewMdContainer = document.getElementById('converter-preview-md-container');
  const previewMdBox = document.getElementById('converter-preview-md-box');
  
  const btnDownload = document.getElementById('btn-converter-download');
  const btnReset = document.getElementById('btn-converter-reset');

  // 1. Ingestion Event Handlers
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
      handleFileSelected(e.dataTransfer.files[0]);
    }
  });

  fileInput.addEventListener('change', (e) => {
    if (e.target.files.length > 0) {
      handleFileSelected(e.target.files[0]);
    }
  });

  // 2. Format adjustment listeners
  selectImageTarget.addEventListener('change', runImageTranscode);

  // 3. Action Buttons
  btnDownload.addEventListener('click', downloadConvertedFile);
  btnReset.addEventListener('click', resetConverter);

  btnCopyCode.addEventListener('click', async () => {
    if (!convertedText) return;
    try {
      await navigator.clipboard.writeText(convertedText);
      
      const origHtml = btnCopyCode.innerHTML;
      btnCopyCode.innerHTML = '<i class="lucide-check"></i>';
      btnCopyCode.style.color = '#10b981';
      
      setTimeout(() => {
        btnCopyCode.innerHTML = origHtml;
        btnCopyCode.style.color = '';
      }, 1500);
    } catch (err) {
      console.error('Copy failure:', err);
    }
  });

  // Detect and route files based on formats
  function handleFileSelected(file) {
    sourceFile = file;
    
    // Properties stats
    statsName.textContent = file.name;
    statsSize.textContent = formatBytes(file.size);
    
    const ext = file.name.split('.').pop().toLowerCase();
    
    // Route file categorizing
    if (file.type.startsWith('image/') || ['ico', 'bmp', 'svg'].includes(ext)) {
      fileCategory = 'image';
      fileSubtype = ext;
      statsType.textContent = `${ext} image`;
      
      // Toggle inputs
      optData.style.display = 'none';
      optMarkdown.style.display = 'none';
      optImage.style.display = 'block';
      
      // Hide other previews
      previewCodeContainer.style.display = 'none';
      previewMdContainer.style.display = 'none';
      previewImgContainer.style.display = 'flex';
      
      // Hide dropzone and show container
      dropzone.style.display = 'none';
      activeContainer.style.display = 'flex';
      
      // Preset default target formats
      if (ext === 'png') selectImageTarget.value = 'image/jpeg';
      else selectImageTarget.value = 'image/png';
      
      setupImageObject(file);

    } else if (ext === 'csv' || file.type === 'text/csv') {
      fileCategory = 'data';
      fileSubtype = 'csv';
      statsType.textContent = 'CSV Spreadsheet';
      
      optImage.style.display = 'none';
      optMarkdown.style.display = 'none';
      optData.style.display = 'block';
      dataDirectionSpan.textContent = 'CSV ➡️ JSON';
      
      previewImgContainer.style.display = 'none';
      previewMdContainer.style.display = 'none';
      previewCodeContainer.style.display = 'flex';
      
      dropzone.style.display = 'none';
      activeContainer.style.display = 'flex';
      
      codeTitleLang.textContent = 'JSON Output';
      
      processCSV(file);

    } else if (ext === 'json' || file.type === 'application/json') {
      fileCategory = 'data';
      fileSubtype = 'json';
      statsType.textContent = 'JSON Structure';
      
      optImage.style.display = 'none';
      optMarkdown.style.display = 'none';
      optData.style.display = 'block';
      dataDirectionSpan.textContent = 'JSON ➡️ CSV';
      
      previewImgContainer.style.display = 'none';
      previewMdContainer.style.display = 'none';
      previewCodeContainer.style.display = 'flex';
      
      dropzone.style.display = 'none';
      activeContainer.style.display = 'flex';
      
      codeTitleLang.textContent = 'CSV Output';
      
      processJSON(file);

    } else if (ext === 'md' || ext === 'markdown') {
      fileCategory = 'markdown';
      fileSubtype = 'md';
      statsType.textContent = 'Markdown Document';
      
      optImage.style.display = 'none';
      optData.style.display = 'none';
      optMarkdown.style.display = 'block';
      
      previewImgContainer.style.display = 'none';
      previewCodeContainer.style.display = 'none';
      previewMdContainer.style.display = 'flex';
      
      dropzone.style.display = 'none';
      activeContainer.style.display = 'flex';
      
      processMarkdown(file);

    } else {
      alert('Unsupported file format. Please drop an Image, CSV, JSON, or Markdown file.');
      resetConverter();
    }
  }

  // --- IMAGE PATHWAYS ---
  function setupImageObject(file) {
    const reader = new FileReader();
    reader.onload = (e) => {
      sourceImage = new Image();
      sourceImage.onload = () => {
        runImageTranscode();
      };
      sourceImage.src = e.target.result;
    };
    reader.readAsDataURL(file);
  }

  function runImageTranscode() {
    if (!sourceImage) return;
    
    const canvas = document.createElement('canvas');
    canvas.width = sourceImage.width;
    canvas.height = sourceImage.height;
    
    const ctx = canvas.getContext('2d');
    
    // Handle white background backing if converting a transparent PNG/SVG to JPEG
    const targetFormat = selectImageTarget.value;
    if (targetFormat === 'image/jpeg') {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    
    ctx.drawImage(sourceImage, 0, 0);
    
    canvas.toBlob((blob) => {
      if (!blob) return;
      convertedBlob = blob;
      previewImg.src = URL.createObjectURL(blob);
    }, targetFormat, 0.95);
  }

  // --- DATA PATHWAYS ---
  function processCSV(file) {
    const reader = new FileReader();
    reader.onload = (e) => {
      const csvContent = e.target.result;
      try {
        const jsonResult = csvToJson(csvContent);
        convertedText = JSON.stringify(jsonResult, null, 2);
        previewCodeBox.textContent = convertedText;
      } catch (err) {
        previewCodeBox.textContent = `Error parsing CSV: ${err.message}`;
        convertedText = '';
      }
    };
    reader.readAsText(file);
  }

  function processJSON(file) {
    const reader = new FileReader();
    reader.onload = (e) => {
      const jsonContent = e.target.result;
      try {
        const jsonObj = JSON.parse(jsonContent);
        const csvResult = jsonToCsv(jsonObj);
        convertedText = csvResult;
        previewCodeBox.textContent = convertedText;
      } catch (err) {
        previewCodeBox.textContent = `Error parsing JSON: ${err.message}\nMake sure your file is a valid JSON array or structured object.`;
        convertedText = '';
      }
    };
    reader.readAsText(file);
  }

  // Robust CSV to JSON client parser
  function csvToJson(csvText) {
    const lines = [];
    let row = [""];
    let inQuotes = false;

    // Custom character-level parser to accurately handle quotes and commas inside fields
    for (let i = 0; i < csvText.length; i++) {
      const c = csvText[i];
      const next = csvText[i+1];
      
      if (c === '"') {
        if (inQuotes && next === '"') { // Double quote escape
          row[row.length - 1] += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (c === ',') {
        if (inQuotes) {
          row[row.length - 1] += c;
        } else {
          row.push("");
        }
      } else if (c === '\r' || c === '\n') {
        if (inQuotes) {
          row[row.length - 1] += c;
        } else {
          if (c === '\r' && next === '\n') i++; // CRLF
          lines.push(row);
          row = [""];
        }
      } else {
        row[row.length - 1] += c;
      }
    }
    if (row.length > 1 || row[0] !== "") {
      lines.push(row);
    }

    if (lines.length < 2) return [];

    const headers = lines[0].map(h => h.trim());
    const result = [];

    for (let r = 1; r < lines.length; r++) {
      const values = lines[r];
      if (values.length === 1 && values[0] === "") continue; // Skip empty row lines
      
      const obj = {};
      for (let h = 0; h < headers.length; h++) {
        let val = values[h] !== undefined ? values[h].trim() : "";
        
        // Attempt smart primitive typings
        if (val.toLowerCase() === 'true') val = true;
        else if (val.toLowerCase() === 'false') val = false;
        else if (val === '') val = null;
        else if (!isNaN(val) && val.trim() !== '') val = Number(val);
        
        obj[headers[h]] = val;
      }
      result.push(obj);
    }
    return result;
  }

  // Robust JSON array to CSV spreadsheet parser
  function jsonToCsv(jsonObj) {
    let arr = null;
    
    if (Array.isArray(jsonObj)) {
      arr = jsonObj;
    } else if (jsonObj && typeof jsonObj === 'object') {
      // If object holds an array inside, let's extract it
      const keys = Object.keys(jsonObj);
      for (const k of keys) {
        if (Array.isArray(jsonObj[k])) {
          arr = jsonObj[k];
          break;
        }
      }
    }
    
    // Fallback: If still single object, convert to array
    if (!arr) {
      if (jsonObj && typeof jsonObj === 'object') {
        arr = [jsonObj];
      } else {
        throw new Error("JSON must be a list of objects or a structured array.");
      }
    }

    if (arr.length === 0) return "";

    // Gather flat headers from keys
    const headersMap = new Set();
    arr.forEach(item => {
      if (item && typeof item === 'object') {
        Object.keys(item).forEach(k => headersMap.add(k));
      }
    });

    const headers = Array.from(headersMap);
    const csvRows = [];
    
    // Header line
    csvRows.push(headers.join(','));

    // Values lines
    arr.forEach(item => {
      const values = headers.map(header => {
        let val = item[header];
        if (val === undefined || val === null) {
          return "";
        }
        
        if (typeof val === 'object') {
          val = JSON.stringify(val); // Sub-structure string conversion
        } else {
          val = String(val);
        }
        
        // Escape commas and double quotes
        if (val.includes(',') || val.includes('"') || val.includes('\n') || val.includes('\r')) {
          val = `"${val.replace(/"/g, '""')}"`;
        }
        return val;
      });
      csvRows.push(values.join(','));
    });

    return csvRows.join('\n');
  }

  // --- MARKDOWN PATHWAYS ---
  function processMarkdown(file) {
    const reader = new FileReader();
    reader.onload = (e) => {
      const mdContent = e.target.result;
      try {
        if (marked && marked.parse) {
          const htmlOutput = sanitizeHtml(marked.parse(mdContent));
          
          // Render HTML page preview
          previewMdBox.innerHTML = htmlOutput;
          
          // Formulate styled document output
          convertedText = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${sourceFile.name.substring(0, sourceFile.name.lastIndexOf('.')) || 'Document'}</title>
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      line-height: 1.6;
      color: #333333;
      max-width: 800px;
      margin: 40px auto;
      padding: 0 20px;
    }
    h1, h2, h3 { color: #111111; margin-top: 1.5em; margin-bottom: 0.5em; border-bottom: 1px solid #eaecef; padding-bottom: 0.3em; }
    h1 { font-size: 2em; }
    h2 { font-size: 1.5em; }
    blockquote { border-left: 4px solid #0056b3; background: #f8f9fa; padding: 10px 20px; margin: 20px 0; color: #555555; }
    code { font-family: monospace; background: #f4f4f4; padding: 2px 5px; border-radius: 4px; font-size: 0.9em; }
    pre { background: #f4f4f4; padding: 15px; border-radius: 6px; overflow: auto; }
    pre code { background: transparent; padding: 0; }
    table { width: 100%; border-collapse: collapse; margin-top: 20px; }
    th, td { border: 1px solid #ddd; padding: 12px; text-align: left; }
    th { background-color: #f2f2f2; }
  </style>
</head>
<body>
  ${htmlOutput}
</body>
</html>`;
        }
      } catch (err) {
        previewMdBox.textContent = `Error parsing Markdown: ${err.message}`;
        convertedText = '';
      }
    };
    reader.readAsText(file);
  }

  function sanitizeHtml(html) {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    doc.querySelectorAll('script, iframe, object, embed, link, meta').forEach(node => node.remove());
    doc.body.querySelectorAll('*').forEach((node) => {
      Array.from(node.attributes).forEach((attr) => {
        const name = attr.name.toLowerCase();
        const value = attr.value.trim().toLowerCase();
        if (name.startsWith('on') || value.startsWith('javascript:')) {
          node.removeAttribute(attr.name);
        }
      });
    });
    return doc.body.innerHTML;
  }

  // --- ACTIONS ---
  function downloadConvertedFile() {
    const link = document.createElement('a');
    const nameWithoutExt = sourceFile.name.substring(0, sourceFile.name.lastIndexOf('.')) || sourceFile.name;
    
    if (fileCategory === 'image' && convertedBlob) {
      const mime = selectImageTarget.value;
      let ext = 'png';
      if (mime === 'image/jpeg') ext = 'jpg';
      if (mime === 'image/webp') ext = 'webp';
      
      link.href = URL.createObjectURL(convertedBlob);
      link.download = `${nameWithoutExt}_converted.${ext}`;
      link.click();
      
      setTimeout(() => URL.revokeObjectURL(link.href), 100);

    } else if (fileCategory === 'data' && convertedText) {
      const ext = fileSubtype === 'csv' ? 'json' : 'csv';
      const mime = fileSubtype === 'csv' ? 'application/json' : 'text/csv';
      
      const blob = new Blob([convertedText], { type: mime });
      link.href = URL.createObjectURL(blob);
      link.download = `${nameWithoutExt}_converted.${ext}`;
      link.click();
      
      setTimeout(() => URL.revokeObjectURL(link.href), 100);

    } else if (fileCategory === 'markdown' && convertedText) {
      const blob = new Blob([convertedText], { type: 'text/html' });
      link.href = URL.createObjectURL(blob);
      link.download = `${nameWithoutExt}_rendered.html`;
      link.click();
      
      setTimeout(() => URL.revokeObjectURL(link.href), 100);
    }
  }

  function resetConverter() {
    sourceFile = null;
    convertedBlob = null;
    convertedText = '';
    sourceImage = null;
    
    fileInput.value = '';
    previewImg.src = '';
    previewCodeBox.textContent = '';
    previewMdBox.innerHTML = '';
    
    activeContainer.style.display = 'none';
    dropzone.style.display = 'flex';
  }
}
