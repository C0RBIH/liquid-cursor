import React, { useState, useEffect } from 'react';
import {
  Plus, MessageSquare, Sparkles, Menu, ExternalLink, Trash2, X
} from 'lucide-react';

const ARENA = 'https://arena.ai';

const load = (key, fallback) => {
  try {
    const v = localStorage.getItem(key);
    return v ? JSON.parse(v) : fallback;
  } catch {
    return fallback;
  }
};

// Открывает ссылку в обычном браузере (ПК и телефон)
const openUrl = async (url) => {
  try {
    if (window.__TAURI_IPC__) {
      const { open } = await import('@tauri-apps/api/shell');
      await open(url);
      return;
    }
    if (window.Capacitor?.isNativePlatform?.()) {
      const { Browser } = await import('@capacitor/browser');
      await Browser.open({ url });
      return;
    }
  } catch (e) {
    console.error(e);
  }
  window.open(url, '_blank');
};

const normalizeUrl = (u) => {
  const s = (u || '').trim();
  if (!s) return '';
  return /^https?:\/\//i.test(s) ? s : 'https://' + s;
};

export default function App() {
  const [folders, setFolders] = useState(() => load('lc_folders', [
    { id: 'work', name: '💼 Работа' },
    { id: 'fun', name: '🎉 Веселье' },
    { id: 'code', name: '💻 Код' }
  ]));
  const [chats, setChats] = useState(() => load('lc_arena_chats', []));
  const [activeFolder, setActiveFolder] = useState('work');
  const [selectedId, setSelectedId] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);

  const [modal, setModal] = useState(null); // 'folder' | 'chat' | null
  const [fTitle, setFTitle] = useState('');
  const [fUrl, setFUrl] = useState('');

  useEffect(() => { localStorage.setItem('lc_folders', JSON.stringify(folders)); }, [folders]);
  useEffect(() => { localStorage.setItem('lc_arena_chats', JSON.stringify(chats)); }, [chats]);

  const currentFolderId = folders.find(f => f.id === activeFolder)?.id ?? folders[0]?.id;
  const folderChats = chats.filter(c => c.folderId === currentFolderId);
  const selected = chats.find(c => c.id === selectedId) || null;

  const openModal = (type) => {
    setFTitle('');
    setFUrl('');
    setModal(type);
  };

  const submitModal = () => {
    const title = fTitle.trim();
    if (!title) return;
    if (modal === 'folder') {
      const f = { id: Date.now().toString(), name: title };
      setFolders(prev => [...prev, f]);
      setActiveFolder(f.id);
    } else if (modal === 'chat') {
      const c = {
        id: Date.now().toString(),
        folderId: currentFolderId,
        title,
        url: normalizeUrl(fUrl) || ARENA,
        notes: ''
      };
      setChats(prev => [...prev, c]);
      setSelectedId(c.id);
    }
    setModal(null);
  };

  const updateChat = (id, patch) => {
    setChats(prev => prev.map(c => c.id === id ? { ...c, ...patch } : c));
  };

  const deleteChat = (id) => {
    setChats(prev => prev.filter(c => c.id !== id));
    setSelectedId(null);
  };

  const deleteFolder = (id) => {
    if (chats.some(c => c.folderId === id)) return;
    setFolders(prev => prev.filter(f => f.id !== id));
  };

  return (
    <div className="relative flex h-screen w-screen overflow-hidden bg-[#0a0a0f] font-sans antialiased text-white">
      {/* Фоновые блики */}
      <div className="absolute -top-32 -left-32 h-96 w-96 rounded-full bg-purple-600/20 blur-[130px] pointer-events-none" />
      <div className="absolute top-1/2 -right-32 h-96 w-96 rounded-full bg-blue-600/20 blur-[140px] pointer-events-none" />
      <div className="absolute -bottom-32 left-1/3 h-96 w-96 rounded-full bg-emerald-600/15 blur-[130px] pointer-events-none" />

      {/* ЛЕВАЯ ПАНЕЛЬ */}
      <div className={`fixed inset-y-0 left-0 z-40 w-80 liquid-glass transition-transform duration-300 md:static md:translate-x-0 ${menuOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex flex-col h-full p-4">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-indigo-400" />
              <span className="font-semibold tracking-wide text-white/90">Liquid Cursor</span>
            </div>
            <button onClick={() => setMenuOpen(false)} className="md:hidden p-1.5 text-white/70">
              <X className="h-4 w-4" />
            </button>
          </div>

          <button
            onClick={() => openUrl(ARENA)}
            className="flex items-center justify-center gap-2 w-full py-2.5 mb-5 rounded-xl bg-indigo-600/70 hover:bg-indigo-600 text-xs font-semibold border border-indigo-400/30"
          >
            <ExternalLink className="h-3.5 w-3.5" /> Открыть Arena
          </button>

          {/* Папки */}
          <div className="flex items-center justify-between text-xs font-semibold text-white/40 uppercase mb-2 px-1">
            <span>Папки</span>
            <button onClick={() => openModal('folder')} title="Новая папка" className="hover:text-white p-1">
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5 mb-5">
            {folders.map(f => (
              <button
                key={f.id}
                onClick={() => setActiveFolder(f.id)}
                className={`px-3 py-1.5 text-xs rounded-xl whitespace-nowrap transition-all border ${currentFolderId === f.id ? 'bg-white/15 border-white/20 text-white' : 'bg-white/5 border-transparent text-white/60 hover:bg-white/10'}`}
              >
                {f.name}
                <span className="ml-1.5 text-white/40">{chats.filter(c => c.folderId === f.id).length}</span>
              </button>
            ))}
          </div>

          {/* Чаты */}
          <div className="flex items-center justify-between text-xs font-semibold text-white/40 uppercase mb-2 px-1">
            <span>Чаты</span>
            <button onClick={() => openModal('chat')} title="Добавить чат" className="hover:text-white p-1">
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto space-y-1 pr-1">
            {folderChats.length === 0 && (
              <div className="text-xs text-white/30 px-2 py-4">
                В этой папке пока пусто. Нажмите «+» и добавьте чат.
              </div>
            )}
            {folderChats.map(chat => (
              <button
                key={chat.id}
                onClick={() => { setSelectedId(chat.id); setMenuOpen(false); }}
                className={`w-full flex items-center gap-2 px-3 py-2 text-sm rounded-xl text-left transition-all border ${selectedId === chat.id ? 'liquid-glass-glow text-white border-white/20 font-medium' : 'border-transparent text-white/60 hover:bg-white/5'}`}
              >
                <MessageSquare className="h-4 w-4 shrink-0 text-indigo-400/80" />
                <span className="truncate">{chat.title}</span>
              </button>
            ))}
          </div>

          {/* Удаление пустой папки */}
          {currentFolderId && folders.length > 1 && !chats.some(c => c.folderId === currentFolderId) && (
            <button
              onClick={() => deleteFolder(currentFolderId)}
              className="mt-3 text-xs text-white/40 hover:text-red-400 text-left px-1"
            >
              🗑 Удалить пустую папку
            </button>
          )}
        </div>
      </div>

      {menuOpen && <div className="fixed inset-0 z-30 bg-black/50 md:hidden" onClick={() => setMenuOpen(false)} />}

      {/* ОСНОВНАЯ ЧАСТЬ */}
      <div className="flex-1 flex flex-col h-full overflow-hidden relative z-10">
        <div className="flex md:hidden items-center p-3 liquid-glass">
          <button onClick={() => setMenuOpen(true)} className="p-2 text-white/80">
            <Menu className="h-5 w-5" />
          </button>
          <span className="ml-2 text-sm text-white/70">Liquid Cursor</span>
        </div>

        <div className="flex-1 overflow-y-auto p-4 md:p-10">
          {!selected ? (
            <div className="h-full flex flex-col items-center justify-center text-center">
              <Sparkles className="h-10 w-10 text-indigo-400/70 mb-4" />
              <h2 className="text-xl font-semibold text-white/90 mb-2">Ваши чаты Arena по папкам</h2>
              <p className="text-sm text-white/50 max-w-md mb-6">
                Откройте чат в Arena, скопируйте ссылку из адресной строки браузера
                и добавьте её сюда кнопкой «+» в нужной папке.
              </p>
              <button
                onClick={() => openUrl(ARENA)}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-sm font-semibold"
              >
                <ExternalLink className="h-4 w-4" /> Открыть Arena
              </button>
            </div>
          ) : (
            <div className="max-w-2xl mx-auto liquid-glass rounded-2xl p-6 space-y-4">
              <div>
                <label className="text-xs text-white/40 uppercase">Название</label>
                <input
                  value={selected.title}
                  onChange={e => updateChat(selected.id, { title: e.target.value })}
                  className="w-full mt-1 bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="text-xs text-white/40 uppercase">Ссылка на чат</label>
                <input
                  value={selected.url}
                  onChange={e => updateChat(selected.id, { url: e.target.value })}
                  onBlur={e => updateChat(selected.id, { url: normalizeUrl(e.target.value) || ARENA })}
                  className="w-full mt-1 bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="text-xs text-white/40 uppercase">Папка</label>
                <select
                  value={selected.folderId}
                  onChange={e => { updateChat(selected.id, { folderId: e.target.value }); setActiveFolder(e.target.value); }}
                  className="w-full mt-1 bg-neutral-900 border border-white/10 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-indigo-500"
                >
                  {folders.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
                </select>
              </div>

              <div>
                <label className="text-xs text-white/40 uppercase">Заметки</label>
                <textarea
                  rows={6}
                  value={selected.notes}
                  onChange={e => updateChat(selected.id, { notes: e.target.value })}
                  placeholder="О чём этот чат, что важного решили..."
                  className="w-full mt-1 bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  onClick={() => openUrl(selected.url)}
                  className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-sm font-semibold"
                >
                  <ExternalLink className="h-4 w-4" /> Открыть чат
                </button>
                <button
                  onClick={() => deleteChat(selected.id)}
                  className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-red-500/30 text-white/70"
                  title="Удалить"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Окно создания папки / добавления чата */}
      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-md p-4">
          <div className="liquid-glass p-6 rounded-2xl w-full max-w-sm">
            <h3 className="text-sm font-semibold mb-3">
              {modal === 'folder' ? 'Новая папка' : 'Добавить чат Arena'}
            </h3>
            <input
              autoFocus
              type="text"
              placeholder={modal === 'folder' ? '📁 Название папки' : 'Название чата'}
              value={fTitle}
              onChange={e => setFTitle(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && modal === 'folder' && submitModal()}
              className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm mb-3 focus:outline-none focus:border-indigo-500"
            />
            {modal === 'chat' && (
              <input
                type="text"
                placeholder="Ссылка на чат (https://arena.ai/...)"
                value={fUrl}
                onChange={e => setFUrl(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && submitModal()}
                className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm mb-3 focus:outline-none focus:border-indigo-500"
              />
            )}
            <div className="flex gap-2 mt-1">
              <button onClick={() => setModal(null)} className="flex-1 py-2 rounded-xl bg-white/10 text-xs hover:bg-white/20">Отмена</button>
              <button onClick={submitModal} className="flex-1 py-2 rounded-xl bg-indigo-600 text-xs font-semibold hover:bg-indigo-500">Добавить</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
