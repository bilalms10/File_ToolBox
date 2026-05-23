// Main Application Orchestrator

// Import tool initializers
import { initCompressor } from './js/compressor.js';
import { initMerger } from './js/merger.js';
import { initQrGenerator } from './js/qr-generator.js';
import { initConverter } from './js/converter.js';
import { initBgRemover } from './js/bg-remover.js';

// Application state
const state = {
  currentTab: 'compressor',
  accentColors: {
    compressor: 'var(--color-compressor)',
    merger: 'var(--color-merger)',
    qr: 'var(--color-qr)',
    converter: 'var(--color-converter)',
    bgremover: 'var(--color-bgremover)',
  },
  accentGlows: {
    compressor: 'var(--color-compressor-glow)',
    merger: 'var(--color-merger-glow)',
    qr: 'var(--color-qr-glow)',
    converter: 'var(--color-converter-glow)',
    bgremover: 'var(--color-bgremover-glow)',
  },
  headerTexts: {
    compressor: {
      title: 'Image Compressor',
      subtitle: 'Optimize and compress image file sizes 100% locally in your browser.'
    },
    merger: {
      title: 'PDF Document Merger',
      subtitle: 'Arrange and combine multiple PDF files into a single structured document.'
    },
    qr: {
      title: 'Dynamic QR Generator',
      subtitle: 'Create fully customized QR codes with colors and center logo overlays.'
    },
    converter: {
      title: 'Local File Converter',
      subtitle: 'Convert between image formats, CSV 🔄 JSON, or Markdown to HTML locally.'
    },
    bgremover: {
      title: 'Local AI Background Remover',
      subtitle: 'Isolate subjects and create transparent cutouts using secure client-side AI.'
    }
  }
};

// Main DOM Elements
const sidebarItems = document.querySelectorAll('.nav-item');
const sections = document.querySelectorAll('.tool-section');
const headerTitleText = document.getElementById('header-title-text');
const headerSubtitleText = document.getElementById('header-subtitle-text');
const glow1 = document.getElementById('glow-1');
const glow2 = document.getElementById('glow-2');

// Initialize Router & Global Events
document.addEventListener('DOMContentLoaded', () => {
  setupNavigation();
  setupAmbientGlowTracking();
  
  // Initialize Submodules
  initCompressor();
  initMerger();
  initQrGenerator();
  initConverter();
  initBgRemover();
});

// Setup sidebar navigation and router views
function setupNavigation() {
  sidebarItems.forEach(item => {
    item.addEventListener('click', () => {
      const targetTab = item.getAttribute('data-tab');
      if (targetTab === state.currentTab) return;
      
      // Update sidebar visual active state
      sidebarItems.forEach(el => el.classList.remove('active'));
      item.classList.add('active');

      // Update active section
      sections.forEach(sec => sec.classList.remove('active'));
      const activeSection = document.getElementById(`section-${targetTab}`);
      if (activeSection) {
        activeSection.classList.add('active');
      }

      // Update header details
      state.currentTab = targetTab;
      const texts = state.headerTexts[targetTab];
      if (texts) {
        headerTitleText.textContent = texts.title;
        headerSubtitleText.textContent = texts.subtitle;
      }

      // Update dynamic theme colors
      const accent = state.accentColors[targetTab];
      const glow = state.accentGlows[targetTab];
      document.documentElement.style.setProperty('--theme-accent', accent);
      document.documentElement.style.setProperty('--theme-accent-glow', glow);
      
      // Re-trigger icon updates (ensure sidebar highlights are correct)
      if (window.lucide) {
        window.lucide.createIcons();
      }
    });
  });
}

// Visual Enhancement: Track cursor movement for interactive background ambient lights
function setupAmbientGlowTracking() {
  document.addEventListener('mousemove', (e) => {
    const x = e.clientX;
    const y = e.clientY;
    
    // Smoothly shift the ambient glow blobs based on coordinates
    if (glow1) {
      glow1.style.transform = `translate(${x * 0.15}px, ${y * 0.15}px)`;
    }
    if (glow2) {
      glow2.style.transform = `translate(${-x * 0.1}px, ${-y * 0.1}px)`;
    }
  });
}

// Utility: Format file sizes cleanly
export function formatBytes(bytes, decimals = 2) {
  if (!+bytes) return '0 Bytes';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
}
