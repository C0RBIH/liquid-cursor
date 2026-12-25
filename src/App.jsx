import React, { useState, useEffect, useRef } from 'react';
import Editor from '@monaco-editor/react';
import {
  Plus, MessageSquare, Send, Settings,
  Code2, Sparkles, Menu, Upload
} from 'lucide-react';

const load = (key, fallback) => {
  try {
    const v = localStorage.getItem(key);
    return v ? JSON.parse(v) : fallback;
  } catch {
    return fallback;
  }
};

export default function App() {
  const [folders, setFolders] = useState(() => load('lc_folders', [
    { id: 'work', name: '💼 Работа' },
    { id: 'fun', name: '🎉 Веселье' },
    { id: 'code', name: '💻 Код' }
  ]));
  const [chats, setChats] = useState(() => load('lc_chats', [
    { id: '1', folderId: 'work', title: 'MSC клиент', messages: [] },
    { id: '2', folderId: 'fun', title: 'Идеи для отпуска', messages: [] }
  ]));
  const [activeFolder, setActiveFolder] = useState('work');
  const [activeChatId, setActiveChatId] = useState('1');

  const [inputMessage, setInputMessage] = useState('');
  const [code, setCode] = useState('// Напиши код или попроси ИИ помочь...\nconsole.log("Hello, Liquid Glass!");');
  const [apiKey, setApiKey] = useState(localStorage.getItem('ai_key') || '');
  const [showSettings, setShowSettings] = useState(false);
  const [isMobileMenu, setIsMobileMenu] = useState(false);
  const [activeTabMobile, setActiveTabMobile] = useState('chat');
  const [loading, setLoading] = useState(false);

  // Своё окошко ввода вместо prompt()
  const [dialog, setDialog] = useState(null);
  const [dialogValue, setDialogValue] = useState('');

  const activeChat = chats.find(c => c.id === activeChatId) || chats[0];
  const chatEndRef = useRef(null);

  useEffect(() => { localStorage.setItem('lc_folders', JSON.stringify(folders)); }, [folders]);
  useEffect(() => { localStorage.setItem('lc_chats', JSON.stringify(chats)); }, [chats]);
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeChat?.messages, loading]);

  const openDialog = (title, placeholder, onOk, multiline = false) => {
    setDialogValue('');
    setDialog({ title, placeholder, onOk, multiline });
  };
  const confirmDialog = () => {
    const v = dialogValue.trim();
    if (v && dialog) dialog.onOk(v);
    setDialog(null);
  };

  const handleCreateFolder = () => {
    openDialog('Название папки', '📁 Проекты', (name) => {
      const f = { id: Date.now().toString(), name };
      setFolders(prev => [...prev, f]);
      setActiveFolder(f.id);
    });
  };

  const handleCreateChat = () => {
    openDialog('Название чата', 'Новый чат', (title) => {
      const c = { id: Date.now().toString(), folderId: activeFolder, title, messages: [] };
      setChats(prev => [...prev, c]);
      setActiveChatId(c.id);
    });
  };

  const handleImportChat = () => {
    openDialog('Вставьте текст переписки из браузера', 'Вставьте сюда текст...', (raw) => {
      const c = {
        id: Date.now().toString(),
        folderId: activeFolder,
        title: 'Импортированный чат',
        messages: [{ role: 'assistant', text: raw }]
      };
      setChats(prev => [...prev, c]);
      setActiveChatId(c.id);
    }, true);
  };

  const updateMessages = (chatId, messages) => {
    setChats(prev => prev.map(c => c.id === chatId ? { ...c, messages } : c));
  };

  const sendMessage = async () => {
    const text = inputMessage.trim();
    if (!text || loading || !activeChat) return;

    const chatId = activeChat.id;
    const history = [...(activeChat.messages || []), { role: 'user', text }];
    updateMessages(chatId, history);
    setInputMessage('');

    if (!apiKey) {
      updateMessages(chatId, [...history, {
        role: 'assistant',
        text: '⚠️ Укажите API-ключ в настройках (кнопка ⚙️ слева вверху), чтобы подключить живой ИИ.'
      }]);
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          messages: [
            { role: 'system', content: 'Ты ИИ-помощник разработчика. Отвечай кратко, понятно и по делу.' },
            ...history.map(m => ({ role: m.role, content: m.text }))
          ]
        })
      });
      const data = await res.json();
      const reply = data.choices?.[0]?.message?.content
        || ('Ошибка: ' + (data.error?.message || 'нет ответа от сервера'));
      updateMessages(chatId, [...history, { role: 'assistant', text: reply }]);
    } catch (e) {
      updateMessages(chatId, [...history, { role: 'assistant', text: 'Ошибка сети: ' + e.message }]);
    }
    setLoading(false);
  };

  return (
    <div className="relative flex h-screen w-screen overflow-hidden bg-[#0a0a0f] font-sans antialiased">
      {/* Цветные блики на фоне */}
      <div className="absolute -top-32 -left-32 h-96 w-96 rounded-full bg-purple-600/20 blur-[130px] pointer-events-none" />
      <div className="absolute top-1/2 -right-32 h-96 w-96 rounded-full bg-blue-600/20 blur-[140px] pointer-events-none" />
      <div className="absolute -bottom-32 left-1/3 h-96 w-96 rounded-full bg-emerald-600/15 blur-[130px] pointer-events-none" />

      {/* ЛЕВАЯ ПАНЕЛЬ */}
      <div className={`fixed inset-y-0 left-0 z-40 w-72 liquid-glass transition-transform duration-300 md:static md:translate-x-0 ${isMobileMenu ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex flex-col h-full p-4">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-indigo-400" />
              <span className="font-semibold tracking-wide text-white/90">Liquid Cursor</span>
            </div>
            <button onClick={() => setShowSettings(true)} className="p-1.5 rounded-lg hover:bg-white/10 text-white/70">
              <Settings className="h-4 w-4" />
            </button>
          </div>

          <div className="flex items-center justify-between text-xs font-semibold text-white/40 uppercase mb-2 px-1">
            <span>Папки</span>
            <button onClick={handleCreateFolder} title="Новая папка" className="hover:text-white p-1">
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="flex gap-1 overflow-x-auto pb-2 mb-4">
            {folders.map(f => (
              <button
                key={f.id}
                onClick={() => setActiveFolder(f.id)}
                className={`px-3 py-1.5 text-xs rounded-xl whitespace-nowrap transition-all border ${activeFolder === f.id ? 'bg-white/15 border-white/20 text-white' : 'bg-white/5 border-transparent text-white/60 hover:bg-white/10'}`}
              >
                {f.name}
              </button>
            ))}
          </div>

          <div className="flex items-center justify-between text-xs font-semibold text-white/40 uppercase mb-2 px-1">
            <span>Чаты</span>
            <div className="flex gap-1">
              <button onClick={handleImportChat} title="Импорт из браузера" className="hover:text-white p-1">
                <Upload className="h-3.5 w-3.5" />
              </button>
              <button onClick={handleCreateChat} title="Новый чат" className="hover:text-white p-1">
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
          <div className="flex-1 overflow-y-auto space-y-1 pr-1">
            {chats.filter(c => c.folderId === activeFolder).map(chat => (
              <button
                key={chat.id}
                onClick={() => { setActiveChatId(chat.id); setIsMobileMenu(false); }}
                className={`w-full flex items-center gap-2 px-3 py-2 text-sm rounded-xl text-left transition-all border ${activeChatId === chat.id ? 'liquid-glass-glow text-white border-white/20 font-medium' : 'border-transparent text-white/60 hover:bg-white/5'}`}
              >
                <MessageSquare className="h-4 w-4 shrink-0 text-indigo-400/80" />
                <span className="truncate">{chat.title}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Затемнение за меню на телефоне */}
      {isMobileMenu && (
        <div className="fixed inset-0 z-30 bg-black/50 md:hidden" onClick={() => setIsMobileMenu(false)} />
      )}

      {/* ЦЕНТР */}
      <div className="flex-1 flex flex-col h-full overflow-hidden relative z-10">
        <div className="flex md:hidden items-center justify-between p-3 liquid-glass">
          <button onClick={() => setIsMobileMenu(true)} className="p-2 text-white/80">
            <Menu className="h-5 w-5" />
          </button>
          <div className="flex gap-2">
            <button onClick={() => setActiveTabMobile('editor')} className={`px-3 py-1 text-xs rounded-lg ${activeTabMobile === 'editor' ? 'bg-white/20 text-white' : 'text-white/50'}`}>Код</button>
            <button onClick={() => setActiveTabMobile('chat')} className={`px-3 py-1 text-xs rounded-lg ${activeTabMobile === 'chat' ? 'bg-white/20 text-white' : 'text-white/50'}`}>ИИ Чат</button>
          </div>
        </div>

        <div className="flex-1 flex flex-col md:flex-row min-h-0 overflow-hidden">
          {/* Редактор */}
          <div className={`flex-1 min-h-0 flex-col border-r border-white/10 ${activeTabMobile === 'editor' ? 'flex' : 'hidden md:flex'}`}>
            <div className="flex items-center gap-2 px-4 py-2.5 liquid-glass text-xs text-white/60">
              <Code2 className="h-3.5 w-3.5 text-blue-400" />
              <span>Workspace / index.js</span>
            </div>
            <div className="flex-1 min-h-0">
              <Editor
                height="100%"
                theme="vs-dark"
                defaultLanguage="javascript"
                value={code}
                onChange={v => setCode(v || '')}
                options={{ minimap: { enabled: false }, fontSize: 13 }}
              />
            </div>
          </div>

          {/* ИИ-чат */}
          <div className={`w-full md:w-96 flex-1 md:flex-none min-h-0 flex-col liquid-glass ${activeTabMobile === 'chat' ? 'flex' : 'hidden md:flex'}`}>
            <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between">
              <span className="text-xs font-semibold tracking-wider text-white/80 uppercase truncate">
                {activeChat?.title || 'AI Assistant'}
              </span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">Online</span>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {(!activeChat?.messages || activeChat.messages.length === 0) && (
                <div className="text-center text-xs text-white/40 mt-10">
                  Задайте вопрос ИИ или вставьте код для анализа.
                </div>
              )}
              {activeChat?.messages?.map((m, idx) => (
                <div key={idx} className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}>
                  <div className={`max-w-[90%] rounded-2xl p-3 text-xs leading-relaxed whitespace-pre-wrap break-words ${m.role === 'user' ? 'bg-indigo-600/60 text-white border border-indigo-400/30' : 'liquid-glass-glow text-white/90'}`}>
                    {m.text}
                  </div>
                </div>
              ))}
              {loading && <div className="text-xs text-white/40">ИИ печатает...</div>}
              <div ref={chatEndRef} />
            </div>

            <div className="p-3 border-t border-white/10">
              <div className="relative flex items-center">
                <input
                  type="text"
                  placeholder="Спроси ИИ о чём угодно..."
                  value={inputMessage}
                  onChange={e => setInputMessage(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && sendMessage()}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 pr-10 text-xs text-white placeholder-white/30 focus:outline-none focus:border-indigo-500/50"
                />
                <button onClick={sendMessage} className="absolute right-1.5 p-1.5 rounded-lg bg-indigo-500/20 hover:bg-indigo-500/40 text-indigo-300">
                  <Send className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Окно настроек */}
      {showSettings && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-md p-4">
          <div className="liquid-glass p-6 rounded-2xl w-full max-w-sm">
            <h3 className="text-sm font-semibold mb-3">Настройки: API-ключ</h3>
            <p className="text-xs text-white/60 mb-3">Введите ключ OpenAI (sk-...) для реальных ответов ИИ:</p>
            <input
              type="password"
              placeholder="sk-..."
              value={apiKey}
              onChange={e => { setApiKey(e.target.value); localStorage.setItem('ai_key', e.target.value); }}
              className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-xs mb-4 focus:outline-none focus:border-indigo-500"
            />
            <button onClick={() => setShowSettings(false)} className="w-full py-2 rounded-xl bg-indigo-600 text-xs font-semibold hover:bg-indigo-500">
              Сохранить и закрыть
            </button>
          </div>
        </div>
      )}

      {/* Окно ввода (создание папки/чата/импорт) */}
      {dialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-md p-4">
          <div className="liquid-glass p-6 rounded-2xl w-full max-w-sm">
            <h3 className="text-sm font-semibold mb-3">{dialog.title}</h3>
            {dialog.multiline ? (
              <textarea
                autoFocus
                rows={8}
                placeholder={dialog.placeholder}
                value={dialogValue}
                onChange={e => setDialogValue(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-xs mb-4 focus:outline-none focus:border-indigo-500"
              />
            ) : (
              <input
                autoFocus
                type="text"
                placeholder={dialog.placeholder}
                value={dialogValue}
                onChange={e => setDialogValue(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && confirmDialog()}
                className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-xs mb-4 focus:outline-none focus:border-indigo-500"
              />
            )}
            <div className="flex gap-2">
              <button onClick={() => setDialog(null)} className="flex-1 py-2 rounded-xl bg-white/10 text-xs hover:bg-white/20">Отмена</button>
              <button onClick={confirmDialog} className="flex-1 py-2 rounded-xl bg-indigo-600 text-xs font-semibold hover:bg-indigo-500">OK</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
