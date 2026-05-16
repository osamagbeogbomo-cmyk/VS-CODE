/**
 * VS Code Clone - script.js
 * A professional, modular implementation of the VS Code UI.
 */

// --- CONFIGURATION & STATE ---
const CONFIG = {
    PROJECT_NAME: 'VSCODE-CLONE',
    THEMES: {
        DARK: 'vs-dark',
        LIGHT: 'vs-light'
    },
    ICON_MAP: {
        folder: 'folder',
        folderOpen: 'folder-opened',
        html: 'file-code',
        css: 'symbol-color',
        js: 'file-code',
        json: 'json',
        md: 'markdown',
        plaintext: 'file'
    }
};

const state = {
    activePanel: 'explorer',
    sidebarVisible: true,
    panelVisible: true,
    activeTab: null,
    tabs: [],
    fileTree: [
        {
            name: 'VSCODE-CLONE',
            type: 'folder',
            open: true,
            children: [
                {
                    name: 'src',
                    type: 'folder',
                    open: true,
                    children: [
                        { name: 'index.html', type: 'file', content: '<!DOCTYPE html>\n<html>\n<body>\n  <h1>Hello VS Code</h1>\n</body>\n</html>' },
                        { name: 'style.css', type: 'file', content: 'body {\n  background: #1e1e1e;\n  color: white;\n}' },
                        { name: 'script.js', type: 'file', content: 'console.log("Hello from VS Code Clone!");' }
                    ]
                },
                { name: 'package.json', type: 'file', content: '{\n  "name": "vscode-clone",\n  "version": "1.0.0"\n}' },
                { name: 'README.md', type: 'file', content: '# VS Code Clone\n\nA beautiful replica of VS Code.' }
            ]
        }
    ],
    editor: null,
    currentTheme: 'dark'
};

// --- DOM ELEMENTS ---
const UI = {
    sidebar: document.getElementById('sidebar'),
    sidebarBody: document.getElementById('sidebar-body'),
    tabBar: document.getElementById('tab-bar'),
    breadcrumb: document.getElementById('breadcrumb'),
    editorArea: document.getElementById('editor-area'),
    panel: document.getElementById('panel'),
    panelBody: document.getElementById('panel-body'),
    statusBarLang: document.getElementById('status-lang'),
    statusBarCursor: document.getElementById('status-cursor'),
    cmdOverlay: document.getElementById('cmd-overlay'),
    cmdInput: document.getElementById('cmd-input'),
    cmdList: document.getElementById('cmd-list'),
    activityIcons: document.querySelectorAll('.activ-icon')
};

// --- UTILS ---
const Utils = {
    getExt: (filename) => filename.split('.').pop().toLowerCase(),
    getIcon: (filename, type, isOpen) => {
        if (type === 'folder') return isOpen ? CONFIG.ICON_MAP.folderOpen : CONFIG.ICON_MAP.folder;
        const ext = Utils.getExt(filename);
        return CONFIG.ICON_MAP[ext] || CONFIG.ICON_MAP.plaintext;
    },
    getLang: (filename) => {
        const ext = Utils.getExt(filename);
        const map = { html: 'html', css: 'css', js: 'javascript', json: 'json', md: 'markdown' };
        return map[ext] || 'plaintext';
    }
};

// --- CORE FUNCTIONALITY ---
const App = {
    init() {
        this.bindEvents();
        this.renderExplorer();
        this.initMonaco();
        this.initResizers();
        
        // Open default file
        const firstFile = state.fileTree[0].children[0].children[0];
        this.openFile(firstFile);
    },

    initResizers() {
        const sidebarHandle = document.getElementById('sidebar-resize');
        const panelHandle = document.getElementById('panel-resize');
        
        // Sidebar Horizontal Resize
        sidebarHandle.addEventListener('mousedown', (e) => {
            document.body.style.cursor = 'col-resize';
            const move = (moveEvent) => {
                const newWidth = moveEvent.clientX - UI.sidebar.getBoundingClientRect().left - 48; // Adjust for activity bar
                if (newWidth > 150 && newWidth < 600) {
                    UI.sidebar.style.width = `${newWidth}px`;
                }
            };
            const up = () => {
                document.body.style.cursor = 'default';
                document.removeEventListener('mousemove', move);
                document.removeEventListener('mouseup', up);
            };
            document.addEventListener('mousemove', move);
            document.addEventListener('mouseup', up);
        });

        // Panel Vertical Resize
        panelHandle.addEventListener('mousedown', (e) => {
            document.body.style.cursor = 'row-resize';
            const move = (moveEvent) => {
                const workbenchRect = document.querySelector('.vsc-workbench').getBoundingClientRect();
                const newHeight = workbenchRect.bottom - moveEvent.clientY;
                if (newHeight > 50 && newHeight < workbenchRect.height - 100) {
                    UI.panel.style.height = `${newHeight}px`;
                }
            };
            const up = () => {
                document.body.style.cursor = 'default';
                document.removeEventListener('mousemove', move);
                document.removeEventListener('mouseup', up);
            };
            document.addEventListener('mousemove', move);
            document.addEventListener('mouseup', up);
        });
    },

    bindEvents() {
        // Activity Bar switching
        UI.activityIcons.forEach(icon => {
            icon.addEventListener('click', () => {
                const panel = icon.dataset.panel;
                if (panel) this.switchPanel(panel);
            });
        });

        // Dropdown Menus
        document.querySelectorAll('.menu-item').forEach(item => {
            const btn = item.querySelector('span');
            const dropdown = item.querySelector('.dropdown');
            
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const isShow = dropdown?.classList.contains('show');
                this.closeAllDropdowns();
                if (!isShow) dropdown?.classList.add('show');
            });
        });

        document.querySelectorAll('.dropdown-item').forEach(opt => {
            opt.addEventListener('click', (e) => {
                e.stopPropagation();
                this.closeAllDropdowns();
                const text = opt.childNodes[0].textContent.trim();
                console.log(`Action selected: ${text}`);
            });
        });

        document.addEventListener('click', () => this.closeAllDropdowns());

        // Command Palette
        window.addEventListener('keydown', (e) => {
            if (e.ctrlKey && e.shiftKey && e.key === 'P') {
                e.preventDefault();
                this.toggleCommandPalette();
            }
        });

        UI.cmdInput.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') this.toggleCommandPalette();
        });
    },

    closeAllDropdowns() {
        document.querySelectorAll('.dropdown').forEach(d => d.classList.remove('show'));
    },

    switchPanel(panel) {
        if (state.activePanel === panel && state.sidebarVisible) {
            state.sidebarVisible = false;
            UI.sidebar.classList.add('hidden');
        } else {
            state.sidebarVisible = true;
            state.activePanel = panel;
            UI.sidebar.classList.remove('hidden');
            UI.activityIcons.forEach(i => i.classList.toggle('active', i.dataset.panel === panel));
            document.getElementById('sidebar-title').textContent = panel.toUpperCase();
            this.renderSidebarContent(panel);
        }
    },

    renderSidebarContent(panel) {
        UI.sidebarBody.innerHTML = '';
        
        switch(panel) {
            case 'explorer':
                this.renderExplorer();
                break;
            case 'search':
                UI.sidebarBody.innerHTML = `
                    <div style="padding: 12px">
                        <input placeholder="Search" style="width:100%; background:#3c3c3c; border:1px solid #555; color:white; padding:4px 8px; font-size:13px; outline:none; margin-bottom:8px">
                        <div style="color:var(--fg-dim); font-size:12px; margin-top:20px; text-align:center">
                            <i class="codicon codicon-search" style="font-size:32px; display:block; margin-bottom:8px"></i>
                            No results found.
                        </div>
                    </div>`;
                break;
            case 'git':
                UI.sidebarBody.innerHTML = `
                    <div style="padding: 12px">
                        <div style="display:flex; justify-content:space-between; margin-bottom:8px">
                            <span>CHANGES</span>
                            <i class="codicon codicon-check"></i>
                        </div>
                        <div style="color:var(--fg-dim); font-size:12px; margin-top:20px; text-align:center">
                            <i class="codicon codicon-source-control" style="font-size:32px; display:block; margin-bottom:8px"></i>
                            Your source control repository is empty.
                        </div>
                    </div>`;
                break;
            case 'debug':
                UI.sidebarBody.innerHTML = `
                    <div style="padding: 20px; text-align:center; color:var(--fg-dim)">
                        <i class="codicon codicon-debug-alt" style="font-size:48px; display:block; margin-bottom:12px; opacity:0.5"></i>
                        <button style="background:var(--accent); color:white; border:none; padding:6px 12px; border-radius:4px; cursor:pointer; width:100%">Run and Debug</button>
                    </div>`;
                break;
            case 'extensions':
                UI.sidebarBody.innerHTML = `
                    <div style="padding: 0; display:flex; flex-direction:column; align-items:center; justify-content:center; height:100%">
                        <div style="text-align:center; color:var(--fg-dim)">
                            <i class="codicon codicon-extensions" style="font-size:64px; display:block; margin-bottom:16px; opacity:0.5"></i>
                            <div style="font-size:13px; font-weight:600; color:var(--fg); margin-bottom:4px">EXTENSIONS</div>
                            <div style="font-size:12px">This is the mock extensions panel.</div>
                        </div>
                    </div>`;
                break;
        }
    },

    renderExplorer() {
        UI.sidebarBody.innerHTML = '';
        const renderNodes = (nodes, depth = 0) => {
            nodes.forEach(node => {
                const item = document.createElement('div');
                item.className = 'tree-item';
                if (state.activeTab === node) item.classList.add('selected');
                item.style.paddingLeft = `${depth * 12 + 12}px`;
                
                const iconClass = Utils.getIcon(node.name, node.type, node.open);
                const arrow = node.type === 'folder' 
                    ? `<i class="codicon codicon-chevron-right arrow ${node.open ? 'open' : ''}"></i>` 
                    : '<span style="width:16px"></span>';
                
                item.innerHTML = `${arrow}<i class="codicon codicon-${iconClass}"></i><span>${node.name}</span>`;
                
                item.onclick = () => {
                    if (node.type === 'folder') {
                        node.open = !node.open;
                        this.renderExplorer();
                    } else {
                        this.openFile(node);
                    }
                };
                
                UI.sidebarBody.appendChild(item);
                if (node.type === 'folder' && node.open && node.children) {
                    renderNodes(node.children, depth + 1);
                }
            });
        };
        renderNodes(state.fileTree);
    },

    openFile(file) {
        if (!state.tabs.includes(file)) {
            state.tabs.push(file);
        }
        state.activeTab = file;
        this.renderTabs();
        this.updateBreadcrumb(file);
        this.updateEditor(file);
        this.renderExplorer();
        
        UI.statusBarLang.textContent = Utils.getLang(file.name).toUpperCase();
    },

    renderTabs() {
        UI.tabBar.innerHTML = '';
        state.tabs.forEach(file => {
            const tab = document.createElement('div');
            tab.className = `tab ${file === state.activeTab ? 'active' : ''}`;
            const iconClass = Utils.getIcon(file.name, 'file');
            
            tab.innerHTML = `
                <i class="codicon codicon-${iconClass}"></i>
                <span class="tab-name">${file.name}</span>
                <span class="tab-close"><i class="codicon codicon-close"></i></span>
            `;
            
            tab.onclick = () => this.openFile(file);
            tab.querySelector('.tab-close').onclick = (e) => {
                e.stopPropagation();
                this.closeTab(file);
            };
            
            UI.tabBar.appendChild(tab);
        });
    },

    closeTab(file) {
        state.tabs = state.tabs.filter(t => t !== file);
        if (state.activeTab === file) {
            state.activeTab = state.tabs[state.tabs.length - 1] || null;
        }
        this.renderTabs();
        if (state.activeTab) this.openFile(state.activeTab);
        else UI.editorArea.innerHTML = '<div style="display:flex;align-items:center;justify-content:center;height:100%;color:var(--fg-dim)">No file open</div>';
    },

    updateBreadcrumb(file) {
        UI.breadcrumb.innerHTML = `<span>${CONFIG.PROJECT_NAME}</span> <i class="codicon codicon-chevron-right"></i> <span>${file.name}</span>`;
    },

    initMonaco() {
        require.config({ paths: { vs: 'https://cdnjs.cloudflare.com/ajax/libs/monaco-editor/0.44.0/min/vs' } });
        require(['vs/editor/editor.main'], () => {
            // Register Suggestions
            this.registerSuggestions();

            state.editor = monaco.editor.create(UI.editorArea, {
                theme: state.currentTheme === 'dark' ? CONFIG.THEMES.DARK : CONFIG.THEMES.LIGHT,
                fontSize: 14,
                fontFamily: 'var(--font-mono)',
                automaticLayout: true,
                minimap: { enabled: true },
                padding: { top: 10 }
            });
            
            state.editor.onDidChangeCursorPosition(e => {
                UI.statusBarCursor.textContent = `Ln ${e.position.lineNumber}, Col ${e.position.column}`;
            });

            if (state.activeTab) this.updateEditor(state.activeTab);
        });
    },

    registerSuggestions() {
        // HTML Suggestions
        monaco.languages.registerCompletionItemProvider('html', {
            provideCompletionItems: () => {
                const suggestions = [
                    {
                        label: '!',
                        kind: monaco.languages.CompletionItemKind.Snippet,
                        insertText: '<!DOCTYPE html>\n<html lang="en">\n<head>\n\t<meta charset="UTF-8">\n\t<title>${1:Document}</title>\n</head>\n<body>\n\t$0\n</body>\n</html>',
                        insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
                        documentation: 'HTML5 Boilerplate'
                    },
                    {
                        label: 'h1',
                        kind: monaco.languages.CompletionItemKind.Snippet,
                        insertText: '<h1>$1</h1>',
                        insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
                        documentation: 'Heading 1'
                    },
                    {
                        label: 'div',
                        kind: monaco.languages.CompletionItemKind.Snippet,
                        insertText: '<div>$1</div>',
                        insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
                        documentation: 'Division'
                    },
                    {
                        label: 'a',
                        kind: monaco.languages.CompletionItemKind.Snippet,
                        insertText: '<a href="$1">$2</a>',
                        insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
                        documentation: 'Anchor link'
                    },
                    {
                        label: 'img',
                        kind: monaco.languages.CompletionItemKind.Snippet,
                        insertText: '<img src="$1" alt="$2">',
                        insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
                        documentation: 'Image'
                    }
                ];
                return { suggestions: suggestions };
            }
        });

        // CSS Suggestions
        monaco.languages.registerCompletionItemProvider('css', {
            provideCompletionItems: () => {
                const suggestions = [
                    {
                        label: 'color',
                        kind: monaco.languages.CompletionItemKind.Property,
                        insertText: 'color: ${1:#000000};',
                        insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
                        documentation: 'Set text color'
                    },
                    {
                        label: 'background',
                        kind: monaco.languages.CompletionItemKind.Property,
                        insertText: 'background: ${1:#ffffff};',
                        insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
                        documentation: 'Set background'
                    },
                    {
                        label: 'display',
                        kind: monaco.languages.CompletionItemKind.Property,
                        insertText: 'display: ${1:flex};',
                        insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
                        documentation: 'Set display mode'
                    }
                ];
                return { suggestions: suggestions };
            }
        });
    },

    updateEditor(file) {
        if (state.editor) {
            const model = monaco.editor.createModel(file.content, Utils.getLang(file.name));
            state.editor.setModel(model);
        }
    },

    toggleCommandPalette() {
        UI.cmdOverlay.classList.toggle('show');
        if (UI.cmdOverlay.classList.contains('show')) UI.cmdInput.focus();
    },

    togglePanel() {
        state.panelVisible = !state.panelVisible;
        UI.panel.classList.toggle('hidden', !state.panelVisible);
    }
};

// Initialize App
App.init();

// Global helpers for HTML onclicks
window.switchPanel = (p) => App.switchPanel(p);
window.togglePanel = () => App.togglePanel();
window.toggleTheme = () => {
    state.currentTheme = state.currentTheme === 'dark' ? 'light' : 'dark';
    document.body.classList.toggle('light-mode', state.currentTheme === 'light');
    if (state.editor) {
        monaco.editor.setTheme(state.currentTheme === 'dark' ? CONFIG.THEMES.DARK : CONFIG.THEMES.LIGHT);
    }
    console.log(`Theme switched to: ${state.currentTheme}`);
};
window.createNewFile = () => alert('New File feature coming soon');
window.createNewFolder = () => alert('New Folder feature coming soon');
window.refreshExplorer = () => App.renderExplorer();
window.collapseAll = () => {
    const collapse = (nodes) => nodes.forEach(n => { if(n.type === 'folder') { n.open = false; if(n.children) collapse(n.children); } });
    collapse(state.fileTree);
    App.renderExplorer();
};
