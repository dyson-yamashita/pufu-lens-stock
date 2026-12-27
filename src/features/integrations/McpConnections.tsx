import { Copy, Layers, LoaderCircle, Pencil, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { translate } from '../../../shared/locale';
import { mcpScopes, type McpConnection, type McpLinkedAccount } from '../../../shared/mcp';
import { skillsSourceUrl } from '../../../shared/skills';
import { applicationError, intlLocale, manualHref, t, useLanguage } from '../../i18n/i18n';
import { api } from '../../lib/api';
import McpConnectionEditor from './McpConnectionEditor';
export default function McpConnections() {
  const { language } = useLanguage();
  const [connections, setConnections] = useState<McpConnection[]>([]);
  const [linked, setLinked] = useState<McpLinkedAccount[]>([]);
  const [url, setUrl] = useState(() => `${window.location.origin}/mcp`);
  const [enabled, setEnabled] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<{
    id: string;
    projects: { id: string; name: string }[];
  } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  useEffect(() => {
    const controller = new AbortController();
    api<{
      linked?: McpLinkedAccount[];
      enabled: boolean;
      url: string;
      connections: McpConnection[];
    }>('/api/v1/mcp/connections', {
      signal: controller.signal,
    })
      .then((data) => {
        setLinked(data.linked ?? []);
        setUrl(data.url);
        setEnabled(data.enabled);
        setConnections(data.connections);
      })
      .catch((error) => {
        if (!controller.signal.aborted) setError(applicationError((error as Error).message));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, []);
  const permissions = (scopes: string[]) =>
    scopes
      .map((scope) =>
        Object.hasOwn(mcpScopes, scope)
          ? translate(language, mcpScopes[scope as keyof typeof mcpScopes])
          : scope,
      )
      .join(t('ui.comments.separator'));
  return (
    <div className="shortcuts-page">
      <section className="mcp-integration" aria-labelledby="mcp-integration-heading">
        <h2 id="mcp-integration-heading" className="integration-heading">
          {t('ui.mcp_connections.mcp_integration')}
        </h2>
        <div className="connect-guide">
          <div className="guide-header">
            <span className="connect-symbol">
              <Layers size={23} aria-hidden="true" />
            </span>
            <div>
              <h3>
                {t('ui.mcp_connections.use_stocks_questions_and_insights_from_chatgpt_and_other')}
              </h3>
              <p>{t('ui.mcp_connections.use_your_saved_information_in_conversations')}</p>
            </div>
          </div>
          <p>{t('ui.mcp_connections.register_the_following_url_in_the_destination_app_and')}</p>
          <div className="mcp-endpoint-field">
            <label htmlFor="mcp-url">{t('ui.mcp_connections.mcp_server_url')}</label>
            <div className="mcp-endpoint">
              <input id="mcp-url" value={url} readOnly onFocus={(event) => event.target.select()} />
              <button
                className="icon-button"
                aria-label={t('ui.mcp_connections.copy_mcp_server_url')}
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(url);
                    setNotice(t('ui.mcp_connections.url_copied'));
                  } catch {
                    setError(t('ui.mcp_connections.select_and_copy_the_url'));
                  }
                }}
              >
                <Copy size={18} aria-hidden="true" />
              </button>
            </div>
          </div>
          {enabled === false && (
            <p role="status">
              {t('ui.mcp_connections.mcp_integration_is_not_configured_yet_this_url_will')}
            </p>
          )}
          <p>{t('ui.mcp_connections.ask_the_connected_app_to_find_stocks_in_a')}</p>
          <p>{t('accounts.mcpHint')}</p>
          {error && (
            <p className="error-box" role="alert">
              {error}
            </p>
          )}
          {notice && <p role="status">{notice}</p>}
          <section className="token-section">
            <div className="section-head">
              <h3 className="section-title">{t('ui.mcp_connections.connected_services')}</h3>
            </div>
            {loading ? (
              <p>
                <LoaderCircle className="spin" size={17} aria-hidden="true" />
                {t('ui.mcp_connections.loading')}
              </p>
            ) : enabled === null ? (
              <p className="token-empty">
                {t('ui.mcp_connections.could_not_load_connected_services')}
              </p>
            ) : enabled === false ? (
              <p className="token-empty">
                {t(
                  'ui.mcp_connections.connected_services_will_appear_here_once_mcp_integration_is',
                )}
              </p>
            ) : !connections.length ? (
              <p className="token-empty">
                {t('ui.mcp_connections.no_connections_yet_register_the_url_above_in_the')}
              </p>
            ) : (
              <ul className="token-list mcp-connections">
                {connections.map((connection) => (
                  <li className="token-row" key={connection.id}>
                    <Layers size={19} aria-hidden="true" />
                    <div className="mcp-connection-details">
                      <strong>{connection.client_name}</strong>
                      {connection.note && <p className="mcp-connection-note">{connection.note}</p>}
                      <p>
                        {connection.project_ids
                          ? connection.project_ids.length === 0
                            ? t('ui.mcp_connections.no_projects')
                            : (
                                connection.projects ??
                                connection.project_ids.map((id) => ({ id, name: id }))
                              )
                                .map((project) => project.name)
                                .join(t('ui.comments.separator'))
                          : (connection.project_name ?? t('ui.app.all_projects'))}
                      </p>
                      <p>{permissions(connection.scopes)}</p>
                      {connection.multi_account && <p>{t('accounts.multi')}</p>}

                      <small>
                        {t('ui.mcp_connections.connected')}
                        {new Date(connection.created_at).toLocaleDateString(intlLocale())}
                        {connection.expires_at &&
                          t('ui.mcp_connections.expires_value', {
                            value0: new Date(connection.expires_at).toLocaleDateString(
                              intlLocale(),
                            ),
                          })}
                      </small>
                    </div>
                    {editing?.id === connection.id ? (
                      <McpConnectionEditor
                        connection={connection}
                        projects={editing.projects}
                        onCancel={() => setEditing(null)}
                        onSave={(updated) => {
                          setConnections((items) =>
                            items.map((item) => (item.id === updated.id ? updated : item)),
                          );
                          setEditing(null);
                          setNotice(t('ui.mcp_connections.saved'));
                        }}
                      />
                    ) : (
                      <div className="mcp-connection-actions">
                        <button
                          className="button secondary"
                          disabled={busy !== null || editing !== null}
                          onClick={async () => {
                            setBusy(connection.id);
                            setNotice('');
                            setError('');
                            try {
                              const current = await api<{
                                connections: McpConnection[];
                                projects: { id: string; name: string }[];
                              }>('/api/v1/mcp/connections?include_projects=true');
                              setConnections(current.connections);
                              if (current.connections.some((item) => item.id === connection.id))
                                setEditing({ id: connection.id, projects: current.projects });
                            } catch (error) {
                              setError(applicationError((error as Error).message));
                            } finally {
                              setBusy(null);
                            }
                          }}
                        >
                          <Pencil size={16} aria-hidden="true" />
                          {t('ui.mcp_connections.edit')}
                        </button>
                        <button
                          className="button danger"
                          disabled={busy !== null || editing !== null}
                          onClick={async () => {
                            if (
                              !window.confirm(
                                t('ui.mcp_connections.disconnect_value', {
                                  value0: connection.client_name,
                                }),
                              )
                            )
                              return;
                            setBusy(connection.id);
                            setError('');
                            try {
                              await api(
                                `/api/v1/mcp/connections/${encodeURIComponent(connection.id)}`,
                                {
                                  method: 'DELETE',
                                },
                              );
                              setConnections((items) =>
                                items.filter((item) => item.id !== connection.id),
                              );
                              setNotice(t('ui.mcp_connections.integration_disconnected'));
                            } catch (error) {
                              setError(applicationError((error as Error).message));
                            } finally {
                              setBusy(null);
                            }
                          }}
                        >
                          <Trash2 size={16} aria-hidden="true" />
                          {busy === connection.id
                            ? t('ui.mcp_connections.disconnecting')
                            : t('ui.mcp_connections.disconnect')}
                        </button>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>
          {linked.length > 0 && (
            <section className="token-section">
              <h3 className="section-title">{t('accounts.linked')}</h3>
              <p>{t('accounts.linkedHint')}</p>
              <ul className="token-list mcp-connections">
                {linked.map((link) => (
                  <li className="token-row" key={link.id}>
                    <Layers size={19} aria-hidden="true" />
                    <div className="mcp-connection-details">
                      <strong>{link.client_name}</strong>
                      <p>
                        {link.projects.map((p) => p.name).join(t('ui.comments.separator')) ||
                          t('ui.mcp_connections.no_projects')}
                      </p>
                      <p>{permissions(link.scopes)}</p>
                      <small>{new Date(link.created_at).toLocaleString(intlLocale())}</small>
                    </div>
                    <button
                      type="button"
                      className="button danger"
                      disabled={busy !== null}
                      onClick={async () => {
                        if (
                          !window.confirm(t('accounts.confirmUnlink', { name: link.client_name }))
                        )
                          return;
                        setBusy(link.id);
                        setError('');
                        try {
                          await api('/api/v1/mcp/linked/' + encodeURIComponent(link.id), {
                            method: 'DELETE',
                          });
                          setLinked((items) => items.filter((item) => item.id !== link.id));
                          setNotice(t('ui.mcp_connections.integration_disconnected'));
                        } catch (error) {
                          setError(applicationError((error as Error).message));
                        } finally {
                          setBusy(null);
                        }
                      }}
                    >
                      {t('accounts.unlink')}
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </section>
      <h2 className="integration-heading">{t('skills.title')}</h2>
      <section className="connect-guide" aria-label={t('skills.title')}>
        <h3>{t('skills.deepen_questions')}</h3>
        <p>{t('skills.summary')}</p>
        <h3>{t('skills.support_pufu')}</h3>
        <p>{t('skills.support_summary')}</p>
        <p>{t('skills.client_requirement')}</p>
        <ul className="skill-links">
          <li>
            <a className="text-link" href={`${manualHref(language)}#skills`}>
              {t('skills.installation_link')}
            </a>
          </li>
          <li>
            <a className="text-link" href={skillsSourceUrl} target="_blank" rel="noreferrer">
              {t('skills.source_link')}
            </a>
          </li>
        </ul>
      </section>
    </div>
  );
}
