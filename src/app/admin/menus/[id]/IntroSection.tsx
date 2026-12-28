'use client';

import { useState, type FormEvent } from 'react';
import { adminFetch } from '@/lib/adminFetch';
import { parseDescription, parseTagList } from '@/lib/menuIntro';
import type { AdminMenuDetail } from '@/lib/types';
import { ALERT, BTN_PRIMARY, CARD, FIELD, FORM_ACTIONS, HINT, INPUT, SECTION_TITLE } from '../../_ui/styles';

const message = (err: unknown) => (err instanceof Error ? err.message : '요청에 실패했습니다');

type Props = {
  detail: AdminMenuDetail;
  onChanged: () => Promise<void>;
  onError: (message: null) => void;
};

export default function IntroSection({ detail, onChanged, onError }: Props) {
  // 입력란은 처음 한 번과 저장 성공 때만 서버에 보낸 값으로 맞춘다.
  const [description, setDescription] = useState(detail.description ?? '');
  const [ingredients, setIngredients] = useState(detail.ingredients.join(', '));
  const [textures, setTextures] = useState(detail.textures.join(', '));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSave(e: FormEvent) {
    e.preventDefault();
    onError(null);
    setError(null);
    const intro = parseDescription(description);
    if (!intro.ok) {
      setError(intro.error);
      return;
    }
    const ingredientList = parseTagList(ingredients);
    if (!ingredientList.ok) {
      setError(ingredientList.error);
      return;
    }
    const textureList = parseTagList(textures);
    if (!textureList.ok) {
      setError(textureList.error);
      return;
    }
    setSaving(true);
    try {
      await adminFetch(`/api/admin/menus/${detail.id}`, {
        method: 'PATCH',
        body: { description: intro.value, ingredients: ingredientList.value, textures: textureList.value },
      });
      setDescription(intro.value);
      setIngredients(ingredientList.value.join(', '));
      setTextures(textureList.value.join(', '));
      await onChanged();
    } catch (err) {
      setError(message(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <form noValidate onSubmit={onSave} className={CARD}>
      <h2 className={SECTION_TITLE}>소개</h2>
      <div className="mt-4 flex flex-col gap-3">
        <label className={FIELD}>
          한 줄 소개{' '}
          <input value={description} onChange={(e) => setDescription(e.target.value)} className={INPUT} />{' '}
          <small className={HINT}>80자까지. 비워서 저장하면 지웁니다</small>
        </label>
        <label className={FIELD}>
          재료 <input value={ingredients} onChange={(e) => setIngredients(e.target.value)} className={INPUT} />{' '}
          <small className={HINT}>쉼표로 구분, 5개까지, 항목마다 20자까지</small>
        </label>
        <label className={FIELD}>
          식감 <input value={textures} onChange={(e) => setTextures(e.target.value)} className={INPUT} />{' '}
          <small className={HINT}>쉼표로 구분, 5개까지, 항목마다 20자까지</small>
        </label>
        {error && (
          <p role="alert" className={ALERT}>
            {error}
          </p>
        )}
        <div className={FORM_ACTIONS}>
          <button type="submit" disabled={saving} className={BTN_PRIMARY}>
            저장
          </button>
        </div>
      </div>
    </form>
  );
}
