import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../../auth/AuthProvider';
import { fullName, avatarOf } from '../../lib/format';

export default function TopBar() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return undefined;
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <nav className="navbar navbar-expand-lg navbar-light _header_nav _padd_t10">
      <div className="container _custom_container">
        <div className="_logo_wrap">
          <span className="navbar-brand">
            <img src="/assets/images/logo.svg" alt="Buddy Script" className="_nav_logo" />
          </span>
        </div>

        <div className="_header_form ms-auto">
          <form className="_header_form_grp" onSubmit={(e) => e.preventDefault()}>
            <svg className="_header_form_svg" xmlns="http://www.w3.org/2000/svg" width="17" height="17" fill="none" viewBox="0 0 17 17">
              <circle cx="7" cy="7" r="6" stroke="#666" />
              <path stroke="#666" strokeLinecap="round" d="M16 16l-3-3" />
            </svg>
            <input className="form-control me-2 _inpt1" type="search" placeholder="input search text" aria-label="Search" />
          </form>
        </div>

        <div className="_header_nav_profile" ref={ref} style={{ position: 'relative' }}>
          <div className="_header_nav_profile_image">
            <img src={avatarOf(user)} alt="" className="_nav_profile_img" />
          </div>
          <div className="_header_nav_dropdown">
            <p className="_header_nav_para">{fullName(user)}</p>
            <button
              type="button"
              className="_header_nav_dropdown_btn _dropdown_toggle"
              onClick={() => setOpen((o) => !o)}
              aria-haspopup="true"
              aria-expanded={open}
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="10" height="6" fill="none" viewBox="0 0 10 6">
                <path fill="#112032" d="M5 5l.354.354L5 5.707l-.354-.353L5 5zm4.354-3.646l-4 4-.708-.708 4-4 .708.708zm-4.708 4l-4-4 .708-.708 4 4-.708.708z" />
              </svg>
            </button>
          </div>

          <div className={`_nav_profile_dropdown _profile_dropdown ${open ? 'show' : ''}`}>
            <div className="_nav_profile_dropdown_info">
              <div className="_nav_profile_dropdown_image">
                <img src={avatarOf(user)} alt="" className="_nav_drop_img" />
              </div>
              <div className="_nav_profile_dropdown_info_txt">
                <h4 className="_nav_dropdown_title">{fullName(user)}</h4>
                <span className="_nav_drop_profile _muted">{user?.email}</span>
              </div>
            </div>
            <hr />
            <ul className="_nav_dropdown_list">
              <li className="_nav_dropdown_list_item">
                <button
                  type="button"
                  className="_nav_dropdown_link _link_btn"
                  onClick={() => void logout()}
                  style={{ width: '100%', textAlign: 'left' }}
                >
                  <div className="_nav_drop_info">
                    <span>
                      <svg xmlns="http://www.w3.org/2000/svg" width="19" height="19" fill="none" viewBox="0 0 19 19">
                        <path stroke="#377DFF" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M6.667 18H2.889A1.889 1.889 0 011 16.111V2.89A1.889 1.889 0 012.889 1h3.778M13.277 14.222L18 9.5l-4.723-4.722M18 9.5H6.667" />
                      </svg>
                    </span>
                    Log Out
                  </div>
                </button>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </nav>
  );
}
