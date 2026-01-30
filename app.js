// Drug Interaction Checker
let combosData = {};
let substances = [];
let selectedSubstances = [];

// Status descriptions
const statusDescriptions = {
  'Low Risk & Synergy': 'These drugs work together to cause an effect greater than the sum of its parts. They aren\'t likely to cause an adverse or undesirable reaction when used carefully.',
  'Low Risk & No Synergy': 'Effects are just additive. The combination is unlikely to cause any adverse or undesirable reaction beyond those that might ordinarily be expected from these drugs.',
  'Low Risk & Decrease': 'One of these drugs may decrease the effects of the other. They aren\'t likely to cause an adverse or undesirable reaction when used carefully.',
  'Caution': 'These drugs have a moderate risk of interaction. Proceed with caution and research thoroughly before combining.',
  'Unsafe': 'There is considerable risk of adverse effects from this combination. Exercise extreme caution and consider avoiding.',
  'Dangerous': 'These drugs have serious risks when combined. This combination should be avoided.',
  'Serotonin Syndrome': 'Risk of serotonin syndrome. This can be life-threatening. Avoid this combination.',
  'Unknown': 'No reliable data available for this combination.'
};

// Status to CSS class mapping
function getStatusClass(status) {
  if (!status) return 'unknown';
  const s = status.toLowerCase();
  if (s.includes('synergy')) return 'synergy';
  if (s.includes('low risk') && s.includes('decrease')) return 'decrease';
  if (s.includes('low risk')) return 'low-risk';
  if (s.includes('caution')) return 'caution';
  if (s.includes('unsafe') || s.includes('serotonin')) return 'unsafe';
  if (s.includes('dangerous')) return 'dangerous';
  return 'unknown';
}

// Get status icon
function getStatusIcon(status) {
  const cls = getStatusClass(status);
  switch(cls) {
    case 'synergy': return '✓+';
    case 'low-risk': return '✓';
    case 'decrease': return '↓';
    case 'caution': return '!';
    case 'unsafe': return '⚠';
    case 'dangerous': return '☠';
    default: return '?';
  }
}

// Format substance name for display
function formatName(name) {
  return name.split(/[-/]/).map(word => 
    word.charAt(0).toUpperCase() + word.slice(1)
  ).join('-').replace(/-/g, ' ').replace(/\s+/g, ' ').trim()
    .replace(/Ghb Gbl/i, 'GHB/GBL')
    .replace(/Mxe/i, 'MXE')
    .replace(/Lsd/i, 'LSD')
    .replace(/Dmt/i, 'DMT')
    .replace(/Dox/i, 'DOx')
    .replace(/Pcp/i, 'PCP')
    .replace(/Amt/i, 'AMT')
    .replace(/Mdma/i, 'MDMA')
    .replace(/Maois/i, 'MAOIs')
    .replace(/Ssris/i, 'SSRIs')
    .replace(/Nbomes/i, 'NBOMes')
    .replace(/2c T X/i, '2C-T-x')
    .replace(/2c X/i, '2C-x')
    .replace(/5 Meo Xxt/i, '5-MeO-xxT');
}

// Get interaction between two substances
function getInteraction(sub1, sub2) {
  const s1 = sub1.toLowerCase();
  const s2 = sub2.toLowerCase();
  
  if (combosData[s1] && combosData[s1][s2]) {
    return combosData[s1][s2];
  }
  if (combosData[s2] && combosData[s2][s1]) {
    return combosData[s2][s1];
  }
  return null;
}

// Initialize app
async function init() {
  try {
    const response = await fetch('combos.json');
    combosData = await response.json();
    substances = Object.keys(combosData).sort();
    
    renderTags();
    renderMatrix();
    setupEventListeners();
  } catch (error) {
    console.error('Failed to load combo data:', error);
  }
}

// Render substance tags
function renderTags() {
  const container = document.getElementById('substanceTags');
  container.innerHTML = substances.map(sub => 
    `<button class="substance-tag" data-substance="${sub}">${formatName(sub)}</button>`
  ).join('');
}

// Render interaction matrix
function renderMatrix() {
  const table = document.getElementById('matrix');
  
  // Header row
  let html = '<thead><tr><th></th>';
  substances.forEach(sub => {
    html += `<th class="col-header">${formatName(sub)}</th>`;
  });
  html += '</tr></thead><tbody>';
  
  // Data rows
  substances.forEach(rowSub => {
    html += `<tr><th class="row-header">${formatName(rowSub)}</th>`;
    substances.forEach(colSub => {
      if (rowSub === colSub) {
        html += '<td class="empty"></td>';
      } else {
        const interaction = getInteraction(rowSub, colSub);
        const status = interaction?.status || 'Unknown';
        const statusClass = getStatusClass(status);
        const icon = getStatusIcon(status);
        html += `<td class="${statusClass}" data-row="${rowSub}" data-col="${colSub}" title="${formatName(rowSub)} + ${formatName(colSub)}: ${status}">${icon}</td>`;
      }
    });
    html += '</tr>';
  });
  html += '</tbody>';
  
  table.innerHTML = html;
}

// Update interaction result display
function updateResult() {
  const container = document.getElementById('interactionResult');
  const resetBtn = document.getElementById('resetBtn');
  
  if (selectedSubstances.length === 0) {
    container.innerHTML = '<p class="instruction">Select two substances above to check their interaction.</p>';
    resetBtn.style.display = 'none';
    updateTagHighlights();
    return;
  }
  
  if (selectedSubstances.length === 1) {
    container.innerHTML = '<p class="instruction">Select another substance to see the interaction.</p>';
    resetBtn.style.display = 'flex';
    updateTagHighlights();
    return;
  }
  
  const [sub1, sub2] = selectedSubstances;
  const interaction = getInteraction(sub1, sub2);
  const status = interaction?.status || 'Unknown';
  const note = interaction?.note || '';
  const statusClass = getStatusClass(status);
  const description = statusDescriptions[status] || statusDescriptions[statusClass.replace('-', ' ').replace(/\b\w/g, c => c.toUpperCase())] || statusDescriptions['Unknown'];
  
  let html = `
    <div class="result-header">
      <span class="result-substances">${formatName(sub1)}</span>
      <span class="result-plus">+</span>
      <span class="result-substances">${formatName(sub2)}</span>
      <button class="clear-btn" onclick="clearSelection()">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <line x1="18" y1="6" x2="6" y2="18"></line>
          <line x1="6" y1="6" x2="18" y2="18"></line>
        </svg>
        Clear
      </button>
    </div>
    <span class="status-badge ${statusClass}">${status}</span>
    <p class="result-description">${description}</p>
  `;
  
  if (note) {
    html += `
      <div class="result-note">
        <strong>Note:</strong> ${note}
      </div>
    `;
  }
  
  container.innerHTML = html;
  resetBtn.style.display = 'flex';
  updateTagHighlights();
}

// Update tag highlights based on selection
function updateTagHighlights() {
  const tags = document.querySelectorAll('.substance-tag');
  
  tags.forEach(tag => {
    const sub = tag.dataset.substance;
    tag.classList.remove('selected', 'highlighted', 'synergy-border', 'low-risk-border', 'caution-border', 'unsafe-border', 'dangerous-border', 'unknown-border');
    
    if (selectedSubstances.includes(sub)) {
      tag.classList.add('selected');
    } else if (selectedSubstances.length === 1) {
      // Highlight based on interaction with selected substance
      const interaction = getInteraction(selectedSubstances[0], sub);
      const status = interaction?.status || 'Unknown';
      const statusClass = getStatusClass(status);
      tag.classList.add('highlighted', `${statusClass}-border`);
    }
  });
}

// Clear selection
function clearSelection() {
  selectedSubstances = [];
  updateResult();
}

// Setup event listeners
function setupEventListeners() {
  // Tag clicks
  document.getElementById('substanceTags').addEventListener('click', (e) => {
    if (e.target.classList.contains('substance-tag')) {
      const sub = e.target.dataset.substance;
      
      if (selectedSubstances.includes(sub)) {
        selectedSubstances = selectedSubstances.filter(s => s !== sub);
      } else if (selectedSubstances.length < 2) {
        selectedSubstances.push(sub);
      } else {
        selectedSubstances = [sub];
      }
      
      updateResult();
    }
  });
  
  // Matrix cell clicks
  document.getElementById('matrix').addEventListener('click', (e) => {
    if (e.target.tagName === 'TD' && e.target.dataset.row) {
      selectedSubstances = [e.target.dataset.row, e.target.dataset.col];
      updateResult();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  });
  
  // Matrix cell hover (tooltip)
  let tooltip = null;
  document.getElementById('matrix').addEventListener('mouseover', (e) => {
    if (e.target.tagName === 'TD' && e.target.dataset.row) {
      const row = e.target.dataset.row;
      const col = e.target.dataset.col;
      const interaction = getInteraction(row, col);
      const status = interaction?.status || 'Unknown';
      
      if (!tooltip) {
        tooltip = document.createElement('div');
        tooltip.className = 'tooltip';
        document.body.appendChild(tooltip);
      }
      
      tooltip.innerHTML = `
        <div class="tooltip-title">${formatName(row)} + ${formatName(col)}</div>
        <div class="tooltip-status">${status}</div>
      `;
      tooltip.style.display = 'block';
    }
  });
  
  document.getElementById('matrix').addEventListener('mousemove', (e) => {
    if (tooltip && tooltip.style.display === 'block') {
      tooltip.style.left = (e.clientX + 10) + 'px';
      tooltip.style.top = (e.clientY + 10) + 'px';
    }
  });
  
  document.getElementById('matrix').addEventListener('mouseout', (e) => {
    if (tooltip && e.target.tagName === 'TD') {
      tooltip.style.display = 'none';
    }
  });
  
  // Reset button
  document.getElementById('resetBtn').addEventListener('click', clearSelection);
  
  // Search
  document.getElementById('searchInput').addEventListener('input', (e) => {
    const query = e.target.value.toLowerCase();
    const tags = document.querySelectorAll('.substance-tag');
    
    tags.forEach(tag => {
      const name = tag.textContent.toLowerCase();
      const substance = tag.dataset.substance.toLowerCase();
      const match = name.includes(query) || substance.includes(query) || 
        // Common aliases
        (query === 'weed' && substance === 'cannabis') ||
        (query === 'beer' && substance === 'alcohol') ||
        (query === 'wine' && substance === 'alcohol') ||
        (query === 'ket' && substance === 'ketamine') ||
        (query === 'shrooms' && substance === 'mushrooms') ||
        (query === 'acid' && substance === 'lsd') ||
        (query === 'molly' && substance === 'mdma') ||
        (query === 'ecstasy' && substance === 'mdma') ||
        (query === 'xanax' && substance === 'benzodiazepines') ||
        (query === 'coke' && substance === 'cocaine') ||
        (query === 'speed' && substance === 'amphetamines') ||
        (query === 'adderall' && substance === 'amphetamines');
      
      tag.style.display = query === '' || match ? '' : 'none';
    });
  });
  
  // Theme toggle
  document.getElementById('themeToggle').addEventListener('click', () => {
    document.body.classList.toggle('light-mode');
  });
}

// Make clearSelection global for onclick
window.clearSelection = clearSelection;

// Start the app
init();
