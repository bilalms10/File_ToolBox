// QR Code Generator Module
import QRCode from 'qrcode';

let qrLogoImage = null; // Stored image object for center logo overlay

export function initQrGenerator() {
  const tabs = document.querySelectorAll('#qr-tabs .sub-tab-btn');
  const inputContainers = document.querySelectorAll('.qr-input-group');
  
  const inputUrl = document.getElementById('qr-input-url');
  const inputText = document.getElementById('qr-input-text');
  const inputWifiSsid = document.getElementById('qr-input-wifi-ssid');
  const inputWifiPass = document.getElementById('qr-input-wifi-pass');
  const inputWifiSec = document.getElementById('qr-input-wifi-sec');
  
  const colorFore = document.getElementById('qr-color-fore');
  const colorBack = document.getElementById('qr-color-back');
  const lblColorFore = document.getElementById('lbl-color-fore');
  const lblColorBack = document.getElementById('lbl-color-back');
  
  const btnLogoUpload = document.getElementById('btn-qr-logo-upload');
  const logoInput = document.getElementById('qr-logo-input');
  const logoFilename = document.getElementById('qr-logo-filename');
  const btnLogoClear = document.getElementById('btn-qr-logo-clear');
  
  const qrCanvas = document.getElementById('qr-canvas');
  const btnDownload = document.getElementById('btn-qr-download');
  const btnCopy = document.getElementById('btn-qr-copy');

  let activeType = 'url'; // Current tab type: 'url', 'text', 'wifi'

  // 1. Setup Form tabs switcher
  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      tabs.forEach(btn => btn.classList.remove('active'));
      tab.classList.add('active');
      
      activeType = tab.getAttribute('data-type');
      
      // Hide all input forms
      inputContainers.forEach(container => container.style.display = 'none');
      
      // Show targeted type form
      const targetGroup = document.getElementById(`qr-group-${activeType}`);
      if (targetGroup) {
        if (activeType === 'wifi') {
          targetGroup.style.display = 'flex'; // Uses flex gap layout
        } else {
          targetGroup.style.display = 'block';
        }
      }
      
      generateQR();
    });
  });

  // 2. Real-time updates listeners
  [inputUrl, inputText, inputWifiSsid, inputWifiPass, inputWifiSec].forEach(input => {
    input.addEventListener('input', generateQR);
    input.addEventListener('change', generateQR);
  });

  // Color Pickers
  colorFore.addEventListener('input', () => {
    lblColorFore.textContent = colorFore.value.toUpperCase();
    generateQR();
  });

  colorBack.addEventListener('input', () => {
    lblColorBack.textContent = colorBack.value.toUpperCase();
    generateQR();
  });

  // 3. Logo Attachment
  btnLogoUpload.addEventListener('click', () => logoInput.click());

  logoInput.addEventListener('change', (e) => {
    if (e.target.files.length === 0) return;
    
    const file = e.target.files[0];
    if (!file.type.startsWith('image/')) {
      alert('Branding logo must be an image.');
      return;
    }
    
    logoFilename.textContent = file.name;
    btnLogoClear.style.display = 'inline-flex';
    
    const reader = new FileReader();
    reader.onload = (event) => {
      qrLogoImage = new Image();
      qrLogoImage.onload = () => {
        generateQR(); // Redraw with logo
      };
      qrLogoImage.src = event.target.result;
    };
    reader.readAsDataURL(file);
  });

  btnLogoClear.addEventListener('click', () => {
    qrLogoImage = null;
    logoInput.value = '';
    logoFilename.textContent = 'No logo selected';
    btnLogoClear.style.display = 'none';
    generateQR();
  });

  // 4. Download & Copy actions
  btnDownload.addEventListener('click', () => {
    const dataUrl = qrCanvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `qrcode_${Date.now()}.png`;
    link.click();
  });

  btnCopy.addEventListener('click', async () => {
    try {
      qrCanvas.toBlob(async (blob) => {
        if (!blob) return;
        const clipboardItem = new ClipboardItem({ 'image/png': blob });
        await navigator.clipboard.write([clipboardItem]);
        
        // Show copies visual state on button
        const origHtml = btnCopy.innerHTML;
        btnCopy.innerHTML = '<i class="lucide-check"></i> Copied!';
        btnCopy.style.borderColor = '#10b981';
        btnCopy.style.color = '#10b981';
        
        setTimeout(() => {
          btnCopy.innerHTML = origHtml;
          btnCopy.style.borderColor = '';
          btnCopy.style.color = '';
        }, 1800);
      });
    } catch (err) {
      console.error('Clipboard write failure:', err);
      alert('Unable to copy image directly to clipboard on this browser. Please use the Save button instead.');
    }
  });

  // Generate QR Code implementation
  function generateQR() {
    let payload = '';

    // Calculate content based on active tab
    if (activeType === 'url') {
      payload = inputUrl.value.trim() || 'https://google.com';
    } else if (activeType === 'text') {
      payload = inputText.value.trim() || 'Empty QR Text';
    } else if (activeType === 'wifi') {
      const ssid = inputWifiSsid.value.trim() || 'WiFi';
      const pass = inputWifiPass.value || '';
      const sec = inputWifiSec.value || 'nopass';
      
      // WiFi QR Standard string: WIFI:S:SSID;T:SEC;P:PASS;;
      // Escape SSID and Password special characters
      const escapedSSID = ssid.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/:/g, '\\:').replace(/,/g, '\\,');
      const escapedPass = pass.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/:/g, '\\:').replace(/,/g, '\\,');
      
      payload = `WIFI:S:${escapedSSID};T:${sec};P:${escapedPass};;`;
    }

    const options = {
      width: 320,
      margin: 1.5,
      errorCorrectionLevel: qrLogoImage ? 'H' : 'M', // High correction required if placing a logo
      color: {
        dark: colorFore.value,
        light: colorBack.value
      }
    };

    // Draw standard QR
    QRCode.toCanvas(qrCanvas, payload, options, (err) => {
      if (err) {
        console.error('QR rendering failed:', err);
        return;
      }
      
      // Draw centered logo overlay if uploaded
      if (qrLogoImage) {
        const ctx = qrCanvas.getContext('2d');
        const canvasSize = qrCanvas.width;
        
        // Define logo proportions (22% of total canvas size is highly safe)
        const logoSize = canvasSize * 0.22;
        const logoPosition = (canvasSize - logoSize) / 2;
        
        // Draw matching background card frame first
        ctx.fillStyle = colorBack.value;
        const frameOffset = 6;
        const frameSize = logoSize + (frameOffset * 2);
        const framePos = logoPosition - frameOffset;
        
        drawRoundedRect(ctx, framePos, framePos, frameSize, frameSize, 10);
        ctx.fill();
        
        // Clip to draw logo image rounded or simply draw image inside frame
        ctx.save();
        drawRoundedRect(ctx, logoPosition, logoPosition, logoSize, logoSize, 6);
        ctx.clip();
        ctx.drawImage(qrLogoImage, logoPosition, logoPosition, logoSize, logoSize);
        ctx.restore();
      }
    });
  }

  // Draw smooth rounded rectangles on canvas
  function drawRoundedRect(ctx, x, y, width, height, radius) {
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + width - radius, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
    ctx.lineTo(x + width, y + height - radius);
    ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
    ctx.lineTo(x + radius, y + height);
    ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
  }

  // Initial draw
  generateQR();
}
