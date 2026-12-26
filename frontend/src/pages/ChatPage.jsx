import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown, ArrowLeft, ArrowUp, Check, CheckCheck, ChevronDown, FileText, ImagePlus, Info,
  LogOut, MessageCircle, Moon, MoreHorizontal, Paperclip, Plus, Search, Send, Settings,
  Smile, Sun, UserPlus, Users, X, Trash2
} from 'lucide-react';
import Avatar from '../components/Avatar.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useSocket } from '../context/SocketContext.jsx';
import api, { errorMessage, fileUrl } from '../services/api.js';

function initials(name = '') {
  return name.split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase();
}

function formatTime(value) {
  if (!value) return '';
  return new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' }).format(new Date(value));
}

function formatDay(value) {
  const date = new Date(value);
  const today = new Date();
  if (date.toDateString() === today.toDateString()) return 'Today';
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  if (date.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return new Intl.DateTimeFormat(undefined, { month: 'long', day: 'numeric', year: date.getFullYear() !== today.getFullYear() ? 'numeric' : undefined }).format(date);
}

function StatusLine({ user, group = false }) {
  if (group) return <span className="status-line">{user?.participants?.length || 0} people</span>;
  return <span className={`status-line ${user?.isOnline ? 'status-online' : ''}`}>{user?.isOnline ? 'Online now' : user?.lastSeen ? `Last seen ${formatTime(user.lastSeen)}` : 'Offline'}</span>;
}

function Toast({ toast, onClose }) {
  if (!toast) return null;
  return <div className={`toast ${toast.type === 'error' ? 'toast-error' : ''}`} role="status">{toast.message}<button onClick={onClose} aria-label="Dismiss"><X size={15} /></button></div>;
}

function PersonRow({ user, onClick, trailing }) {
  return <button className="person-row" onClick={onClick}><Avatar user={user} /><span className="person-copy"><strong>{user.username}</strong><small>{user.about || user.email || (user.isOnline ? 'Online' : 'Start a conversation')}</small></span>{trailing}</button>;
}

function GroupDialog({ onClose, onCreate, toast }) {
  const [name, setName] = useState('');
  const [term, setTerm] = useState('');
  const [people, setPeople] = useState([]);
  const [selected, setSelected] = useState([]);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (term.trim().length < 2) { setPeople([]); return undefined; }
    const timer = setTimeout(() => api.get('/users/search', { params: { q: term.trim() } }).then(({ data }) => setPeople(data.users)).catch(error => toast(errorMessage(error), 'error')), 250);
    return () => clearTimeout(timer);
  }, [term, toast]);
  function toggle(id) { setSelected(items => items.includes(id) ? items.filter(item => item !== id) : [...items, id]); }
  async function submit(event) {
    event.preventDefault();
    if (selected.length === 0) return toast('Choose at least one person for your group.', 'error');
    setBusy(true);
    try { await onCreate(name.trim(), selected); onClose(); }
    catch (error) { toast(errorMessage(error), 'error'); }
    finally { setBusy(false); }
  }
  return <div className="modal-backdrop" onMouseDown={event => event.target === event.currentTarget && onClose()}>
    <form className="modal-card" onSubmit={submit}>
      <div className="modal-heading"><div><span className="eyebrow muted-eyebrow">MAKE IT A GROUP</span><h3>Start a group chat</h3></div><button type="button" className="icon-button" onClick={onClose}><X size={18} /></button></div>
      <label className="field-label">Group name<input value={name} onChange={event => setName(event.target.value)} placeholder="The weekend crew" minLength="2" maxLength="64" required /></label>
      <label className="field-label">Add people<div className="search-field modal-search"><Search size={16} /><input value={term} onChange={event => setTerm(event.target.value)} placeholder="Search by name or email" /></div></label>
      <div className="selection-list">{people.map(person => <button type="button" className={`selection-person ${selected.includes(person._id) ? 'is-selected' : ''}`} key={person._id} onClick={() => toggle(person._id)}><Avatar user={person} size="sm" /><span>{person.username}</span><span className="selection-check">{selected.includes(person._id) && <Check size={14} />}</span></button>)}
        {term.length >= 2 && people.length === 0 && <div className="mini-empty">No people found for that search.</div>}
        {term.length < 2 && <div className="mini-empty">Type at least two letters to find people.</div>}
      </div>
      {selected.length > 0 && <p className="selected-note">{selected.length} {selected.length === 1 ? 'person' : 'people'} selected</p>}
      <button className="primary-button modal-submit" disabled={busy}>{busy ? 'Creating…' : 'Create group'} <ArrowUp size={16} /></button>
    </form>
  </div>;
}

function ProfileDialog({ user, onClose, onUpdated, toast }) {
  const [username, setUsername] = useState(user.username);
  const [about, setAbout] = useState(user.about || '');
  const [avatar, setAvatar] = useState(null);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    try {
      let profilePicture;
      if (avatar) {
        const body = new FormData();
        body.append('file', avatar);
        const { data } = await api.post('/users/profile-picture', body);
        profilePicture = data.file.id;
      }
      const updates = { username, about };
      if (profilePicture) updates.profilePicture = profilePicture;
      const { data } = await api.put('/users/profile', updates);
      onUpdated(data.user);
      if (currentPassword || newPassword) {
        await api.put('/users/change-password', { currentPassword, newPassword });
      }
      toast('Your profile is up to date.');
      onClose();
    } catch (error) {
      toast(errorMessage(error), 'error');
    } finally {
      setBusy(false);
    }
  }
  return <div className="modal-backdrop" onMouseDown={event => event.target === event.currentTarget && onClose()}>
    <form className="modal-card profile-modal" onSubmit={submit}>
      <div className="modal-heading"><div><span className="eyebrow muted-eyebrow">YOUR ACCOUNT</span><h3>Profile & settings</h3></div><button type="button" className="icon-button" onClick={onClose}><X size={18} /></button></div>
      <label className="profile-avatar-picker"><Avatar user={{ ...user, profilePicture: avatar ? URL.createObjectURL(avatar) : user.profilePicture }} size="lg" /><span>Change profile picture<small>JPG, PNG or GIF · up to 5 MB</small></span><input type="file" className="hidden" accept="image/png,image/jpeg,image/gif" onChange={event => setAvatar(event.target.files?.[0] || null)} /></label>
      <label className="field-label">Your name<input value={username} onChange={event => setUsername(event.target.value)} minLength="2" maxLength="32" required /></label>
      <label className="field-label">About you<input value={about} onChange={event => setAbout(event.target.value)} placeholder="A little something about you" maxLength="140" /></label>
      <div className="settings-divider"><span>CHANGE PASSWORD</span></div>
      <label className="field-label">Current password<input type="password" autoComplete="current-password" value={currentPassword} onChange={event => setCurrentPassword(event.target.value)} placeholder="Leave blank to keep it" /></label>
      <label className="field-label">New password<input type="password" autoComplete="new-password" minLength="8" value={newPassword} onChange={event => setNewPassword(event.target.value)} placeholder="At least 8 characters" /></label>
      <button className="primary-button modal-submit" disabled={busy}>{busy ? 'Saving…' : 'Save changes'} <Check size={16} /></button>
    </form>
  </div>;
}

export default function ChatPage() {
  const { user, setUser, logout } = useAuth();
  const socket = useSocket();
  const [conversations, setConversations] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [hasMore, setHasMore] = useState(false);
  const [search, setSearch] = useState('');
  const [people, setPeople] = useState([]);
  const [toastState, setToastState] = useState(null);
  const [showGroup, setShowGroup] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const [typingUser, setTypingUser] = useState(null);
  const [dark, setDark] = useState(() => localStorage.getItem('loop-theme') === 'dark');
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [mobileChat, setMobileChat] = useState(false);
  const messagePane = useRef(null);
  const olderAnchor = useRef(false);
  const typingTimer = useRef(null);
  const selectedFile = useRef(null);
  const active = conversations.find(item => item._id === activeId) || null;
  const otherUser = active && !active.isGroup ? active.participants.find(person => person._id !== user._id) : null;
  const conversationTitle = active?.isGroup ? active.groupName : otherUser?.username;
  const toast = useCallback((message, type = 'success') => setToastState({ message, type, key: Date.now() }), []);

  const loadConversations = useCallback(async () => {
    const { data } = await api.get('/conversations');
    setConversations(data.conversations);
    return data.conversations;
  }, []);

  useEffect(() => {
    loadConversations().catch(error => toast(errorMessage(error), 'error'));
  }, [loadConversations, toast]);

  useEffect(() => {
    if (search.trim().length < 2) { setPeople([]); return undefined; }
    const timer = setTimeout(() => api.get('/users/search', { params: { q: search.trim() } }).then(({ data }) => setPeople(data.users)).catch(error => toast(errorMessage(error), 'error')), 250);
    return () => clearTimeout(timer);
  }, [search, toast]);

  useEffect(() => {
    if (!activeId || !socket) { setMessages([]); return undefined; }
    let cancelled = false;
    setMessages([]);
    setTypingUser(null);
    api.get(`/messages/${activeId}`).then(({ data }) => {
      if (!cancelled) {
        setMessages(data.messages);
        setHasMore(data.hasMore);
        if (data.messages.length) socket.emit('mark_read', { conversationId: activeId });
        loadConversations().catch(error => toast(errorMessage(error), 'error'));
      }
    }).catch(error => { if (!cancelled) toast(errorMessage(error), 'error'); });
    socket.emit('join_conversation', { conversationId: activeId }, response => {
      if (response?.error && !cancelled) toast(response.error, 'error');
    });
    return () => { cancelled = true; socket.emit('stop_typing', { conversationId: activeId }); };
  }, [activeId, socket, loadConversations, toast]);

  useEffect(() => {
    if (!socket) return undefined;
    const receive = message => {
      setConversations(items => items.map(item => item._id === message.conversationId
        ? { ...item, lastMessage: message, updatedAt: message.createdAt, unreadCount: item._id === activeId ? 0 : (item.unreadCount || 0) + (message.sender?._id === user._id ? 0 : 1) }
        : item));
      if (message.conversationId !== activeId) return;
      setMessages(items => items.some(item => item._id === message._id) ? items : [...items, message]);
      if (message.sender?._id !== user._id) {
        socket.emit('message_delivered', { messageId: message._id });
        socket.emit('mark_read', { conversationId: activeId });
      }
    };
    const presence = ({ userId, isOnline, lastSeen }) => {
      setConversations(items => items.map(item => ({
        ...item,
        participants: item.participants.map(person => person._id === userId ? { ...person, isOnline, lastSeen: lastSeen || person.lastSeen } : person)
      })));
      setPeople(items => items.map(person => person._id === userId ? { ...person, isOnline, lastSeen: lastSeen || person.lastSeen } : person));
    };
    const online = payload => presence({ ...payload, isOnline: true });
    const offline = payload => presence({ ...payload, isOnline: false });
    const typing = payload => {
      if (payload.conversationId !== activeId || payload.userId === user._id) return;
      const person = active?.participants.find(item => item._id === payload.userId);
      setTypingUser(person?.username || 'Someone');
    };
    const stopTyping = payload => { if (payload.conversationId === activeId) setTypingUser(null); };
    const delivered = ({ messageId, userId }) => setMessages(items => items.map(message => message._id === messageId
      ? { ...message, deliveredTo: [...new Set([...(message.deliveredTo || []).map(String), userId])] } : message));
    const read = ({ conversationId, userId }) => {
      if (conversationId === activeId) setMessages(items => items.map(message => message.sender?._id === user._id
        ? { ...message, readBy: [...new Set([...(message.readBy || []).map(String), userId])] } : message));
    };
    const deleted = ({ conversationId, messageId }) => {
      if (conversationId === activeId) setMessages(items => items.filter(message => message._id !== messageId));
      loadConversations().catch(error => toast(errorMessage(error), 'error'));
    };
    const updated = conversation => setConversations(items => items.map(item => item._id === conversation._id ? conversation : item));
    const socketError = payload => toast(payload.message || 'A real-time update failed.', 'error');
    socket.on('receive_message', receive);
    socket.on('user_online', online);
    socket.on('user_offline', offline);
    socket.on('typing', typing);
    socket.on('stop_typing', stopTyping);
    socket.on('message_delivered', delivered);
    socket.on('message_read', read);
    socket.on('message_deleted', deleted);
    socket.on('conversation_updated', updated);
    socket.on('socket_error', socketError);
    return () => {
      socket.off('receive_message', receive);
      socket.off('user_online', online);
      socket.off('user_offline', offline);
      socket.off('typing', typing);
      socket.off('stop_typing', stopTyping);
      socket.off('message_delivered', delivered);
      socket.off('message_read', read);
      socket.off('message_deleted', deleted);
      socket.off('conversation_updated', updated);
      socket.off('socket_error', socketError);
    };
  }, [socket, activeId, active, user._id, loadConversations, toast]);

  useEffect(() => {
    if (!messagePane.current) return;
    if (olderAnchor.current) {
      const pane = messagePane.current;
      pane.scrollTop = pane.scrollHeight - pane.dataset.previousHeight;
      olderAnchor.current = false;
    } else {
      messagePane.current.scrollTop = messagePane.current.scrollHeight;
    }
  }, [messages]);

  useEffect(() => {
    const timer = setTimeout(() => setToastState(null), 4200);
    return () => clearTimeout(timer);
  }, [toastState]);

  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    localStorage.setItem('loop-theme', dark ? 'dark' : 'light');
  }, [dark]);

  const visibleConversations = useMemo(() => conversations.filter(conversation => {
    if (!search.trim() || search.trim().length >= 2) return true;
    const name = conversation.isGroup ? conversation.groupName : conversation.participants.find(person => person._id !== user._id)?.username;
    return name?.toLowerCase().includes(search.toLowerCase());
  }), [conversations, search, user._id]);

  async function openConversation(conversation) {
    if (conversation._id) {
      setActiveId(conversation._id);
      setShowDetails(false);
      setMobileChat(true);
      setSearch('');
      setPeople([]);
      setConversations(items => items.map(item => item._id === conversation._id ? { ...item, unreadCount: 0 } : item));
      return;
    }
    try {
      const { data } = await api.post('/conversations', { userId: conversation._id });
      await loadConversations();
      setActiveId(data.conversation._id);
      setMobileChat(true);
      setSearch('');
      setPeople([]);
    } catch (error) { toast(errorMessage(error), 'error'); }
  }

  async function createGroup(name, memberIds) {
    const { data } = await api.post('/conversations/group', { name, memberIds });
    await loadConversations();
    setActiveId(data.conversation._id);
    setMobileChat(true);
  }

  function announceTyping(value) {
    setDraft(value);
    if (!activeId || !socket) return;
    socket.emit('typing', { conversationId: activeId });
    clearTimeout(typingTimer.current);
    typingTimer.current = setTimeout(() => socket.emit('stop_typing', { conversationId: activeId }), 1100);
  }

  async function sendMessage(event) {
    event?.preventDefault();
    if (sending || (!draft.trim() && !selectedFile.current)) return;
    setSending(true);
    try {
      let attachmentIds = [];
      if (selectedFile.current) {
        const body = new FormData();
        body.append('file', selectedFile.current);
        const { data } = await api.post('/files', body);
        attachmentIds = [data.file.id];
      }
      const content = draft.trim();
      const message = await new Promise((resolve, reject) => {
        socket.emit('send_message', { conversationId: activeId, content, attachmentIds }, response => {
          if (response?.error) reject(new Error(response.error));
          else resolve(response.message);
        });
      });
      setMessages(items => items.some(item => item._id === message._id) ? items : [...items, message]);
      setDraft('');
      selectedFile.current = null;
      const fileInput = document.getElementById('attachment-input');
      if (fileInput) fileInput.value = '';
      socket.emit('stop_typing', { conversationId: activeId });
      await loadConversations();
    } catch (error) { toast(errorMessage(error), 'error'); }
    finally { setSending(false); }
  }

  async function loadOlder(event) {
    const pane = event.currentTarget;
    if (pane.scrollTop > 30 || !hasMore || messages.length === 0) return;
    pane.dataset.previousHeight = String(pane.scrollHeight);
    olderAnchor.current = true;
    try {
      const { data } = await api.get(`/messages/${activeId}`, { params: { before: messages[0]._id } });
      setMessages(items => [...data.messages, ...items]);
      setHasMore(data.hasMore);
    } catch (error) { olderAnchor.current = false; toast(errorMessage(error), 'error'); }
  }

  async function deleteMessage(id) {
    try {
      await api.delete(`/messages/${id}`);
      setMessages(items => items.filter(message => message._id !== id));
    } catch (error) { toast(errorMessage(error), 'error'); }
  }

  async function logoutUser() {
    try { await logout(); }
    catch (error) { toast(errorMessage(error), 'error'); }
  }

  async function updateGroupMember(id, action) {
    try {
      const body = action === 'add' ? { addMemberId: id } : { removeMemberId: id };
      const { data } = await api.put(`/conversations/${activeId}`, body);
      setConversations(items => items.map(item => item._id === activeId ? data.conversation : item));
      toast(action === 'add' ? 'Person added to the group.' : 'Person removed from the group.');
    } catch (error) { toast(errorMessage(error), 'error'); }
  }

  const isAdmin = active?.admins?.some(id => String(id?._id || id) === user._id);
  const [memberSearch, setMemberSearch] = useState('');
  const [memberResults, setMemberResults] = useState([]);
  useEffect(() => {
    if (memberSearch.trim().length < 2) { setMemberResults([]); return undefined; }
    const timer = setTimeout(() => api.get('/users/search', { params: { q: memberSearch.trim() } }).then(({ data }) => setMemberResults(data.users)).catch(error => toast(errorMessage(error), 'error')), 250);
    return () => clearTimeout(timer);
  }, [memberSearch, toast]);

  return <main className={`chat-shell ${mobileChat ? 'mobile-chat-open' : ''}`}>
    <aside className="sidebar">
      <div className="sidebar-top">
        <Link className="brand" to="/"><span className="brand-mark">l</span> loop<span>talk</span></Link>
        <button className="icon-button quiet" onClick={() => setShowGroup(true)} title="New group"><Plus size={19} /></button>
      </div>
      <div className="sidebar-welcome"><span className="eyebrow muted-eyebrow">YOUR INBOX</span><h1>Conversations</h1></div>
      <div className="sidebar-search"><div className="search-field"><Search size={16} /><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Find someone or a chat…" /><kbd>⌘ K</kbd></div></div>
      <div className="conversation-scroll">
        {search.trim().length >= 2 && <>
          <div className="list-label search-label">PEOPLE</div>
          {people.map(person => <PersonRow key={person._id} user={person} onClick={() => openConversation(person)} trailing={<ArrowUp size={15} className="person-arrow" />} />)}
          {people.length === 0 && <p className="search-empty">No people found.</p>}
        </>}
        <div className="list-label">{search.trim().length >= 2 ? 'CHATS' : 'RECENT'}</div>
        {visibleConversations.map(conversation => {
          const person = conversation.isGroup ? null : conversation.participants.find(item => item._id !== user._id);
          const heading = conversation.isGroup ? conversation.groupName : person?.username || 'Conversation';
          return <button className={`conversation-item ${activeId === conversation._id ? 'conversation-active' : ''}`} key={conversation._id} onClick={() => openConversation(conversation)}>
            <Avatar user={conversation.isGroup ? conversation : person} />
            <span className="conversation-copy"><span className="conversation-title">{conversation.isGroup && <Users size={13} />}{heading}</span><span className="conversation-preview">{conversation.lastMessage?.sender?._id === user._id && 'You: '}{conversation.lastMessage?.content || (conversation.lastMessage?.messageType ? 'Attachment' : 'Start a conversation')}</span></span>
            <span className="conversation-meta">{conversation.lastMessage && <time>{formatTime(conversation.lastMessage.createdAt)}</time>}{conversation.unreadCount > 0 && <b className="unread-pill">{conversation.unreadCount}</b>}</span>
          </button>;
        })}
        {visibleConversations.length === 0 && search.length < 2 && <div className="sidebar-empty"><span className="empty-icon"><MessageCircle size={21} /></span><strong>A little quiet here</strong><p>Search for someone to start your first conversation.</p></div>}
      </div>
      <div className="sidebar-bottom">
        <Avatar user={user} size="sm" />
        <button className="profile-mini" onClick={() => setShowProfile(true)}><strong>{user.username}</strong><small>My profile & settings</small></button>
        <button className="icon-button quiet" onClick={() => setDark(value => !value)} title={dark ? 'Use light theme' : 'Use dark theme'}>{dark ? <Sun size={17} /> : <Moon size={17} />}</button>
        <button className="icon-button quiet" onClick={logoutUser} title="Sign out"><LogOut size={17} /></button>
      </div>
    </aside>

    <section className={`chat-main ${!active ? 'chat-main-empty' : ''}`}>
      {active ? <>
        <header className="chat-header">
          <button className="icon-button back-button" onClick={() => setMobileChat(false)} aria-label="Back to chats"><ArrowLeft size={19} /></button>
          <Avatar user={active.isGroup ? active : otherUser} />
          <button className="chat-heading" onClick={() => setShowDetails(value => !value)}><strong>{conversationTitle}</strong><StatusLine user={active.isGroup ? active : otherUser} group={active.isGroup} /></button>
          <div className="header-actions"><button className="icon-button" onClick={() => setShowDetails(value => !value)} title="Conversation details"><Info size={18} /></button><button className="icon-button" title="More options" onClick={() => setShowDetails(value => !value)}><MoreHorizontal size={19} /></button></div>
        </header>
        <div className={`chat-content ${showDetails ? 'details-open' : ''}`}>
          <div className="message-column">
            <div className="message-pane" ref={messagePane} onScroll={loadOlder}>
              <div className="chat-intro"><span className="intro-rule" /><span>{active.isGroup ? 'A new little corner for the group' : 'The beginning of something good'}</span><span className="intro-rule" /></div>
              {messages.map((message, index) => {
                const mine = message.sender?._id === user._id;
                const previous = messages[index - 1];
                const newDay = !previous || new Date(previous.createdAt).toDateString() !== new Date(message.createdAt).toDateString();
                const senderName = active.isGroup && !mine && (!previous || previous.sender?._id !== message.sender?._id);
                return <div key={message._id}>
                  {newDay && <div className="day-divider"><span>{formatDay(message.createdAt)}</span></div>}
                  <div className={`message-row ${mine ? 'message-mine' : ''}`}>
                    {!mine && active.isGroup && <Avatar user={message.sender} size="xs" />}
                    <div className="message-stack">
                      {senderName && <span className="message-sender">{message.sender?.username}</span>}
                      <div className={`message-bubble ${mine ? 'bubble-mine' : ''}`}>
                        {message.content && <p>{message.content}</p>}
                        {message.attachments?.map(file => file.mimeType.startsWith('image/')
                          ? <a key={file._id} href={fileUrl(file)} target="_blank" rel="noreferrer"><img className="message-image" src={fileUrl(file)} alt={file.originalName} /></a>
                          : <a className="message-file" key={file._id} href={fileUrl(file)}><FileText size={18} /><span>{file.originalName}<small>{(file.size / 1024).toFixed(0)} KB · PDF</small></span></a>)}
                        <span className="message-foot"><time>{formatTime(message.createdAt)}</time>{mine && (message.readBy?.length > 1 ? <CheckCheck size={14} className="read-tick" /> : <Check size={14} />)}</span>
                        {mine && <button className="delete-message" title="Delete message" onClick={() => deleteMessage(message._id)}><Trash2 size={13} /></button>}
                      </div>
                    </div>
                  </div>
                </div>;
              })}
              {typingUser && <div className="typing-line"><span className="typing-dots"><i /><i /><i /></span>{typingUser} is typing</div>}
              {messages.length === 0 && <div className="no-messages"><span>👋</span><strong>Say hello</strong><p>Send the first message and get the conversation going.</p></div>}
            </div>
            <form className="composer" onSubmit={sendMessage}>
              {selectedFile.current && <div className="attachment-chip"><Paperclip size={13} />{selectedFile.current.name}<button type="button" onClick={() => { selectedFile.current = null; document.getElementById('attachment-input').value = ''; }}> <X size={13} /></button></div>}
              <div className="composer-row">
                <label className="icon-button composer-attach" title="Attach image or PDF"><Paperclip size={19} /><input id="attachment-input" type="file" className="hidden" accept="image/png,image/jpeg,image/gif,application/pdf" onChange={event => { selectedFile.current = event.target.files?.[0] || null; setDraft(value => `${value}`); }} /></label>
                <button type="button" className="icon-button composer-emoji" title="Add a smile" onClick={() => announceTyping(`${draft}😊`)}><Smile size={19} /></button>
                <input className="message-input" value={draft} onChange={event => announceTyping(event.target.value)} placeholder="Write something kind…" maxLength="4000" aria-label="Message" />
                <span className="composer-divider" />
                <button className="send-button" type="submit" disabled={sending || (!draft.trim() && !selectedFile.current)} aria-label="Send message">{sending ? <span className="button-spinner" /> : <Send size={17} />}</button>
              </div>
              <div className="composer-caption">Press <kbd>Enter</kbd> to send <span>Messages are just between you.</span></div>
            </form>
          </div>
          {showDetails && <aside className="details-panel">
            <div className="details-top"><span>DETAILS</span><button className="icon-button" onClick={() => setShowDetails(false)}><X size={17} /></button></div>
            <Avatar user={active.isGroup ? active : otherUser} size="xl" className="details-avatar" />
            <h3>{conversationTitle}</h3><StatusLine user={active.isGroup ? active : otherUser} group={active.isGroup} />
            {active.isGroup ? <>
              <div className="details-section-title"><span>PEOPLE IN THIS GROUP</span><span>{active.participants.length}</span></div>
              {active.participants.map(person => <div className="member-row" key={person._id}><Avatar user={person} size="xs" /><span>{person.username}{person._id === user._id && ' (you)'}{active.admins?.some(id => String(id?._id || id) === person._id) && <small> · admin</small>}</span>{isAdmin && person._id !== user._id && <button className="icon-button member-remove" title={`Remove ${person.username}`} onClick={() => updateGroupMember(person._id, 'remove')}><X size={14} /></button>}</div>)}
              {isAdmin && <div className="member-add"><div className="search-field"><Search size={14} /><input value={memberSearch} onChange={event => setMemberSearch(event.target.value)} placeholder="Add someone…" /></div>{memberResults.filter(person => !active.participants.some(member => member._id === person._id)).map(person => <button className="member-result" key={person._id} onClick={() => { updateGroupMember(person._id, 'add'); setMemberSearch(''); setMemberResults([]); }}><UserPlus size={15} />{person.username}<Plus size={14} /></button>)}</div>}
            </> : <>
              <div className="details-about"><span>ABOUT</span><p>{otherUser?.about || 'A little mystery makes a good conversation.'}</p></div>
              <div className="details-about"><span>EMAIL</span><p>{otherUser?.email}</p></div>
              <div className="details-about"><span>LAST SEEN</span><p>{otherUser?.isOnline ? 'Online now' : otherUser?.lastSeen ? formatDay(otherUser.lastSeen) : 'Not available'}</p></div>
            </>}
            <div className="details-note"><Info size={14} /> Your conversations are private to their members.</div>
          </aside>}
        </div>
      </> : <div className="welcome-state"><div className="welcome-illustration"><div className="welcome-circle"><MessageCircle size={34} /></div><span className="welcome-spark spark-a">✳</span><span className="welcome-spark spark-b">✳</span><div className="welcome-mini-card"><span className="mini-dot" /><span className="mini-line" /></div></div><span className="eyebrow muted-eyebrow">A SPACE FOR YOUR PEOPLE</span><h2>Make room for<br /><em>good conversation.</em></h2><p>Pick a conversation to jump back in, or find someone new to say hello to.</p><button className="text-action" onClick={() => document.querySelector('.sidebar-search input')?.focus()}>Find a person <ArrowUp size={15} /></button><div className="welcome-foot"><span className="presence-key" /> Private. Personal. Just yours.</div></div>}
    </section>
    <Toast toast={toastState} onClose={() => setToastState(null)} />
    {showGroup && <GroupDialog onClose={() => setShowGroup(false)} onCreate={createGroup} toast={toast} />}
    {showProfile && <ProfileDialog user={user} onClose={() => setShowProfile(false)} onUpdated={setUser} toast={toast} />}
  </main>;
}
