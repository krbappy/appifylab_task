import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { useMutation, useQueryClient, type InfiniteData } from '@tanstack/react-query';
import type { AxiosError, AxiosProgressEvent } from 'axios';
import type { ApiErrorBody, FeedItem, Paginated, Visibility } from '@appify/shared';
import { postsApi } from '../../api/posts';
import { FEED_KEY } from '../../hooks/useFeed';
import { useAuth } from '../../auth/AuthProvider';
import { avatarOf } from '../../lib/format';

const MAX_BYTES = 8 * 1024 * 1024;
const ALLOWED = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

export default function CreatePost() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);

  const [text, setText] = useState('');
  const [visibility, setVisibility] = useState<Visibility>('public');
  const [image, setImage] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [fileError, setFileError] = useState('');
  const [progress, setProgress] = useState(0);

  const reset = () => {
    setText('');
    setVisibility('public');
    setImage(null);
    if (preview) URL.revokeObjectURL(preview);
    setPreview(null);
    setProgress(0);
    if (fileRef.current) fileRef.current.value = '';
  };

  const mutation = useMutation({
    mutationFn: () =>
      postsApi.create({ text, visibility, image }, (e: AxiosProgressEvent) => {
        if (e.total) setProgress(Math.round((e.loaded / e.total) * 100));
      }),
    onSuccess: (post) => {
      queryClient.setQueryData<InfiniteData<Paginated<FeedItem>>>(FEED_KEY, (data) => {
        if (!data?.pages?.length) return data;
        const pages = [...data.pages];
        pages[0] = { ...pages[0], items: [post, ...pages[0].items] };
        return { ...data, pages };
      });
      reset();
    },
  });

  const onPickFile = (e: ChangeEvent<HTMLInputElement>) => {
    setFileError('');
    const file = e.target.files?.[0];
    if (!file) return;
    if (!ALLOWED.includes(file.type)) {
      setFileError('Please choose a JPG, PNG, WebP or GIF image.');
      return;
    }
    if (file.size > MAX_BYTES) {
      setFileError('Image must be 8 MB or smaller.');
      return;
    }
    setImage(file);
    if (preview) URL.revokeObjectURL(preview);
    setPreview(URL.createObjectURL(file));
  };

  const removeImage = () => {
    setImage(null);
    if (preview) URL.revokeObjectURL(preview);
    setPreview(null);
    if (fileRef.current) fileRef.current.value = '';
  };

  const canPost = (text.trim() || image) && !mutation.isPending;

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (canPost) mutation.mutate();
  };

  const errorMessage = (mutation.error as AxiosError<ApiErrorBody> | null)?.response?.data?.error?.message;

  return (
    <div className="_feed_inner_text_area _b_radious6 _padd_b24 _padd_t24 _padd_r24 _padd_l24 _mar_b16">
      <form onSubmit={onSubmit}>
        <div className="_feed_inner_text_area_box">
          <div className="_feed_inner_text_area_box_image">
            <img src={avatarOf(user)} alt="" className="_txt_img" />
          </div>
          <div className="_feed_inner_text_area_box_form" style={{ flex: 1 }}>
            <textarea
              className="form-control _textarea"
              placeholder="Write something ..."
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={2}
              style={{ width: '100%' }}
            />
          </div>
        </div>

        {mutation.isError && <div className="_form_alert" style={{ marginTop: 12 }}>{errorMessage || 'Could not publish your post.'}</div>}
        {fileError && <span className="_field_error">{fileError}</span>}

        {preview && (
          <div className="_image_preview">
            <button type="button" className="_image_preview_remove" onClick={removeImage} aria-label="Remove image">
              ×
            </button>
            <img src={preview} alt="preview" />
          </div>
        )}
        {mutation.isPending && image && (
          <div className="_upload_bar" aria-hidden>
            <span style={{ width: `${progress}%` }} />
          </div>
        )}

        <div className="_feed_inner_text_area_bottom" style={{ marginTop: 16 }}>
          <div className="_feed_inner_text_area_item">
            <div className="_feed_inner_text_area_bottom_photo _feed_common">
              <button
                type="button"
                className="_feed_inner_text_area_bottom_photo_link"
                onClick={() => fileRef.current?.click()}
              >
                <span className="_feed_inner_text_area_bottom_photo_iamge _mar_img">
                  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" fill="none" viewBox="0 0 20 20">
                    <path fill="#666" d="M13.916 0c3.109 0 5.18 2.429 5.18 5.914v8.17c0 3.486-2.072 5.916-5.18 5.916H5.999C2.89 20 .827 17.572.827 14.085v-8.17C.827 2.43 2.897 0 6 0h7.917zm0 1.504H5.999c-2.321 0-3.799 1.735-3.799 4.41v8.17c0 2.68 1.472 4.412 3.799 4.412h7.917c2.328 0 3.807-1.734 3.807-4.411v-8.17c0-2.678-1.478-4.411-3.807-4.411zM6.831 4.64c1.265 0 2.292 1.125 2.292 2.51 0 1.386-1.027 2.511-2.292 2.511S4.54 8.537 4.54 7.152c0-1.386 1.026-2.51 2.291-2.51z" />
                  </svg>
                </span>
                Photo
              </button>
              <input ref={fileRef} type="file" accept={ALLOWED.join(',')} onChange={onPickFile} hidden />
            </div>

            <div className="_feed_inner_text_area_bottom_event _feed_common">
              <select
                className="_privacy_select"
                value={visibility}
                onChange={(e) => setVisibility(e.target.value as Visibility)}
                aria-label="Post visibility"
              >
                <option value="public">🌐 Public</option>
                <option value="private">🔒 Private</option>
              </select>
            </div>
          </div>

          <div className="_feed_inner_text_area_btn">
            <button
              type="submit"
              className="_feed_inner_text_area_btn_link"
              disabled={!canPost}
              style={!canPost ? { opacity: 0.6 } : undefined}
            >
              <svg className="_mar_img" xmlns="http://www.w3.org/2000/svg" width="14" height="13" fill="none" viewBox="0 0 14 13">
                <path fill="#fff" fillRule="evenodd" d="M6.37 7.879l2.438 3.955a.335.335 0 00.34.162c.068-.01.23-.05.289-.247l3.049-10.297a.348.348 0 00-.09-.35.341.341 0 00-.34-.088L1.75 4.03a.34.34 0 00-.247.289.343.343 0 00.16.347L5.666 7.17 9.2 3.597a.5.5 0 01.712.703L6.37 7.88z" clipRule="evenodd" />
              </svg>
              <span>{mutation.isPending ? 'Posting…' : 'Post'}</span>
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
