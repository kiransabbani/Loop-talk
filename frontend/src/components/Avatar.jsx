import { fileUrl } from '../services/api.js';

const colors = ['#dce9e3', '#f6e5d9', '#e4e2f3', '#f2e8c8', '#dcebf1'];

export default function Avatar({ user, size = 'md', className = '', pictureUrl = '' }) {
  const label = user?.username || user?.groupName || 'Chat';
  const picture = user?.profilePicture || user?.groupPicture;
  const color = colors[(label.charCodeAt(0) || 0) % colors.length];
  return (
    <span className={`avatar avatar-${size} ${className}`} style={{ backgroundColor: color }}>
      {pictureUrl || picture
        ? <img src={pictureUrl || fileUrl(picture)} alt="" />
        : <span>{label.slice(0, 1).toUpperCase()}</span>}
      {user?.isOnline && <i className="online-dot" />}
    </span>
  );
}
