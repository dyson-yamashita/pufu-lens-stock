import { useId, useState } from 'react';
import { translate } from '../../../shared/locale';
import { mcpConnectionNoteLimit, mcpScopes, type McpConnection } from '../../../shared/mcp';
import { applicationError, t, useLanguage } from '../../i18n/i18n';
import { api } from '../../lib/api';

// チェックを外して元に戻すと、同じ選択でも並び順が変わる。
function sameSelection(selected: string[] | null, original: string[] | null) {
  if (selected === null || original === null) return selected === original;
  return selected.length === original.length && selected.every((id) => original.includes(id));
}

export default function McpConnectionEditor({
  connection,
  projects,
  onSave,
  onCancel,
}: {
  connection: McpConnection;
  projects: { id: string; name: string }[];
  onSave: (connection: McpConnection) => void;
  onCancel: () => void;
}) {
  const { language } = useLanguage();
  const noteHintId = useId();
  const [note, setNote] = useState(connection.note ?? '');
  const [name, setName] = useState(connection.client_name);
  const originalProjects =
    connection.project_ids === undefined
      ? connection.project_id
        ? [connection.project_id]
        : null
      : connection.project_ids;
  const [projectIds, setProjectIds] = useState(originalProjects);
  // 対象を操作するまで、アーカイブ中の選択や別画面の最新設定を維持する。
  const keepProjects = projectIds === connection.project_ids;
  const [scopes, setScopes] = useState(connection.scopes);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  return (
    <form
      className="mcp-connection-editor"
      onSubmit={async (event) => {
        event.preventDefault();
        setSaving(true);
        setError('');
        try {
          const noteChanged = note !== (connection.note ?? '');
          // メモだけの編集では別画面で変更された権限やプロジェクトを上書きしない。
          const noteOnly =
            noteChanged &&
            name.trim() === connection.client_name.trim() &&
            sameSelection(projectIds, originalProjects) &&
            sameSelection(scopes, connection.scopes);
          const result = await api<{ connection: McpConnection }>(
            `/api/v1/mcp/connections/${encodeURIComponent(connection.id)}`,
            {
              method: 'PATCH',
              body: JSON.stringify(
                noteOnly
                  ? { note }
                  : {
                      ...(noteChanged ? { note } : {}),
                      client_name: name.trim(),
                      ...(keepProjects ? { keep_projects: true } : { project_ids: projectIds }),
                      scopes,
                    },
              ),
            },
          );
          onSave(result.connection);
        } catch (error) {
          setError(applicationError((error as Error).message));
        } finally {
          setSaving(false);
        }
      }}
    >
      <fieldset disabled={saving}>
        <legend>{t('ui.mcp_connections.edit')}</legend>
        <label>
          {t('ui.mcp_connections.name')}
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            required
            maxLength={100}
          />
        </label>
        <label>
          {translate(language, 'mcp.note')}
          <textarea
            autoComplete="off"
            rows={3}
            maxLength={mcpConnectionNoteLimit}
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder={translate(language, 'mcp.noteExample')}
            aria-describedby={noteHintId}
          />
        </label>
        <small className="mcp-note-hint" id={noteHintId}>
          {translate(language, 'mcp.noteHint', { limit: mcpConnectionNoteLimit })}
        </small>
        <fieldset>
          <legend>{t('ui.mcp_connections.project')}</legend>
          <label className="mcp-permission">
            <input
              type="radio"
              name="project-access"
              checked={projectIds === null}
              onChange={() => setProjectIds(null)}
            />
            {t('ui.app.all_projects')}
          </label>
          <label className="mcp-permission">
            <input
              type="radio"
              name="project-access"
              checked={projectIds !== null}
              onChange={() => setProjectIds([])}
            />
            {t('ui.mcp_connections.selected_projects')}
          </label>
          {projectIds !== null && (
            <div className="mcp-project-options">
              {projects.map((project) => (
                <label className="mcp-permission" key={project.id}>
                  <input
                    type="checkbox"
                    checked={projectIds.includes(project.id)}
                    onChange={(event) =>
                      setProjectIds((current) =>
                        event.target.checked
                          ? [...(current ?? []), project.id]
                          : (current ?? []).filter((id) => id !== project.id),
                      )
                    }
                  />
                  {project.name}
                </label>
              ))}
            </div>
          )}
          <p>{t('ui.mcp_connections.projects_help')}</p>
        </fieldset>
        <fieldset>
          <legend>{t('ui.mcp_connections.permissions')}</legend>
          {Object.entries(mcpScopes).map(([scope, label]) => (
            <label className="mcp-permission" key={scope}>
              <input
                type="checkbox"
                checked={scopes.includes(scope)}
                disabled={!(connection.authorized_scopes ?? connection.scopes).includes(scope)}
                onChange={(event) =>
                  setScopes((current) =>
                    event.target.checked
                      ? [...current, scope]
                      : current.filter((value) => value !== scope),
                  )
                }
              />
              {translate(language, label)}
            </label>
          ))}
        </fieldset>
        <p>{t('ui.mcp_connections.edit_help')}</p>
        {error && (
          <p role="alert" className="error-box">
            {error}
          </p>
        )}
        <div className="mcp-connection-actions">
          <button
            type="submit"
            className="button primary"
            disabled={!name.trim() || (!keepProjects && projectIds?.length === 0)}
          >
            {t(saving ? 'ui.mcp_connections.saving' : 'ui.mcp_connections.save')}
          </button>
          <button type="button" className="button secondary" onClick={onCancel}>
            {t('ui.mcp_connections.cancel')}
          </button>
        </div>
      </fieldset>
    </form>
  );
}
