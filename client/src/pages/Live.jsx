import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  BookOpen,
  Calendar,
  ChevronLeft,
  Clock,
  Download,
  Hand,
  Maximize,
  MessageSquare,
  Mic,
  MicOff,
  MonitorUp,
  PanelRightClose,
  PanelRightOpen,
  PhoneOff,
  Send,
  Users,
  Video,
  VideoOff,
} from "lucide-react";
import { api, downloadFile } from "../api";
import {
  dateTime,
  Empty,
  Header,
  Loader,
  PageHead,
  Toast,
} from "../components";
import { useAuth } from "../AuthContext";

export function LiveList() {
  const [items, setItems] = useState(null),
    [error, setError] = useState("");
  useEffect(() => {
    api("/live")
      .then(setItems)
      .catch((e) => {
        setError(e.message);
        setItems([]);
      });
  }, []);
  const groups = items
    ? [
        [
          "live",
          "Ao vivo agora",
          items.filter((item) => item.status === "live"),
        ],
        [
          "scheduled",
          "Agendados",
          items.filter((item) => item.status === "scheduled"),
        ],
        [
          "ended",
          "Encerrados",
          items.filter((item) => item.status === "ended"),
        ],
      ].filter(([, , list]) => list.length)
    : [];
  return (
    <>
      <Header />
      <main className="catalog">
        <div className="container">
          <PageHead
            eyebrow="Agenda de capacitação"
            title="Treinamentos ao vivo"
          >
            Participe de encontros com especialistas e interação em tempo real.
          </PageHead>
          {error ? (
            <div className="alert error">{error}</div>
          ) : !items ? (
            <Loader />
          ) : items.length ? (
            <div className="live-groups">
              {groups.map(([status, title, list]) => (
                <section className="live-section" key={status}>
                  <div className="live-section-head">
                    <span className={`status ${status}`}>{title}</span>
                    <small>
                      {list.length}{" "}
                      {list.length === 1 ? "treinamento" : "treinamentos"}
                    </small>
                  </div>
                  <div className="live-list">
                    {list.map((l) => (
                      <article key={l.id}>
                        <div className="live-date">
                          <strong>{new Date(l.starts_at).getDate()}</strong>
                          <span>
                            {new Date(l.starts_at).toLocaleDateString(
                              "pt-BR",
                              {
                                month: "short",
                              },
                            )}
                          </span>
                        </div>
                        <div className="live-info">
                          <div>
                            <span className={`status ${l.status}`}>
                              {l.status === "live"
                                ? "Ao vivo agora"
                                : l.status === "ended"
                                  ? "Encerrado"
                                  : "Agendado"}
                            </span>
                            <span>{l.category}</span>
                          </div>
                          <h2>{l.title}</h2>
                          <p>{l.description}</p>
                          <div className="live-meta">
                            <span>
                              <Calendar />
                              {dateTime(l.starts_at)}
                            </span>
                            <span>
                              <Clock />
                              {l.duration} min
                            </span>
                            <span>
                              <Users />
                              {l.instructor}
                            </span>
                          </div>
                        </div>
                        <Link className="btn" to={`/sala/${l.id}`}>
                          {l.status === "live"
                            ? "Entrar na aula"
                            : l.status === "ended"
                              ? "Ver gravação"
                              : "Ver detalhes"}
                        </Link>
                      </article>
                    ))}
                  </div>
                </section>
              ))}
            </div>
          ) : (
            <Empty title="Nenhum treinamento agendado">
              A agenda será atualizada quando novos encontros forem publicados.
            </Empty>
          )}
        </div>
      </main>
    </>
  );
}
export function LiveRoom() {
  const { id } = useParams(),
    nav = useNavigate(),
    { user } = useAuth();
  const [live, setLive] = useState(null),
    [joined, setJoined] = useState(false),
    [sharing, setSharing] = useState(false),
    [panel, setPanel] = useState(true),
    [tab, setTab] = useState("chat"),
    [mic, setMic] = useState(true),
    [cam, setCam] = useState(true),
    [hand, setHand] = useState(false),
    [text, setText] = useState(""),
    [question, setQuestion] = useState(""),
    [messages, setMessages] = useState([]),
    [participants, setParticipants] = useState([]),
    [toast, setToast] = useState(""),
    [error, setError] = useState(""),
    [seconds, setSeconds] = useState(0);
  const room = useRef();
  useEffect(() => {
    api(`/live/${id}`)
      .then(setLive)
      .catch((e) => setError(e.message));
  }, [id]);
  useEffect(() => {
    if (!user) return;
    Promise.all([api(`/live/${id}/messages`), api(`/live/${id}/participants`)])
      .then(([chat, people]) => {
        setMessages(chat);
        setParticipants(people);
      })
      .catch(() => {});
  }, [id, user, joined]);
  useEffect(() => {
    if (!joined) return;
    const timer = setInterval(() => setSeconds((value) => value + 1), 1000);
    return () => clearInterval(timer);
  }, [joined]);
  const clock = new Date(seconds * 1000).toISOString().slice(11, 19);
  async function join() {
    if (!user) return nav(`/login?redirect=/sala/${id}`);
    try {
      await api(`/live/${id}/join`, { method: "POST" });
      setJoined(true);
      setSeconds(0);
      setToast("Você entrou na aula. Sua presença está sendo registrada.");
    } catch (e) {
      setToast(e.message);
    }
  }
  async function leave() {
    if (joined) {
      try {
        const d = await api(`/live/${id}/leave`, { method: "POST" });
        setToast(
          d.certificate
            ? `Presença de ${d.percentage}% registrada. Certificado emitido.`
            : `Presença encerrada: ${d.percentage}% registrada.`,
        );
        setJoined(false);
      } catch (e) {
        setToast(e.message);
      }
    } else nav("/ao-vivo");
  }
  async function getMaterial(material) {
    try {
      await downloadFile(`/materials/${material.id}/download`, material.title);
      setToast("Download iniciado.");
    } catch (e) {
      setToast(e.message);
    }
  }
  async function send(e) {
    e.preventDefault();
    if (!user) return nav(`/login?redirect=/sala/${id}`);
    if (!text.trim()) return;
    try {
      const saved = await api(`/live/${id}/messages`, {
        method: "POST",
        body: JSON.stringify({ message: text, type: "chat" }),
      });
      setMessages([...messages, saved]);
      setText("");
    } catch (e) {
      setToast(e.message);
    }
  }
  async function sendQuestion() {
    if (!user) return nav(`/login?redirect=/sala/${id}`);
    if (!question.trim()) return;
    try {
      const saved = await api(`/live/${id}/messages`, {
        method: "POST",
        body: JSON.stringify({ message: question, type: "question" }),
      });
      setQuestion("");
      setToast("Pergunta enviada.");
      setMessages([...messages, saved]);
    } catch (e) {
      setToast(e.message);
    }
  }
  if (error)
    return (
      <div className="auth-required dark">
        <VideoOff />
        <h2>Sala indisponível</h2>
        <p>{error}</p>
        <button className="btn" onClick={() => nav("/ao-vivo")}>
          Voltar à agenda
        </button>
      </div>
    );
  if (!live) return <Loader />;
  return (
    <div className={`live-room ${panel ? "" : "panel-closed"}`} ref={room}>
      <header>
        <Link to="/ao-vivo">
          <ChevronLeft />
        </Link>
        <div>
          <span className="dot" />
          <strong>{live.title}</strong>
          <small>{live.instructor}</small>
        </div>
        <span className="room-clock">
          {joined
            ? `PRESENÇA · ${clock}`
            : live.status === "live"
              ? "AO VIVO"
              : live.status === "ended"
                ? "ENCERRADA"
                : "AGENDADA"}
        </span>
      </header>
      <div className="room-body">
        <main className={sharing ? "sharing" : ""}>
          {sharing ? (
            <>
              <div className="shared-screen">
                <div className="slide">
                  <span>Okamed Academy</span>
                  <h1>{live.title}</h1>
                  <p>{live.description}</p>
                </div>
              </div>
              <div className="instructor-pip">
                {cam ? <Video /> : <VideoOff />}
                <span>{live.instructor}</span>
              </div>
            </>
          ) : (
            <div className="instructor-video">
              <div className="video-person">
                <Video />
                <span>
                  {live.status === "live"
                    ? "Aguardando sinal de vídeo"
                    : "A transmissão ainda não foi iniciada"}
                </span>
                {(user?.role === "admin" || user?.role === "instructor") &&
                  !live.provider && (
                    <small className="provider-note">
                      Configure um provedor de transmissão para iniciar áudio e
                      vídeo.
                    </small>
                  )}
              </div>
              <div>
                <strong>{live.instructor}</strong>
                <span>Instrutor</span>
              </div>
            </div>
          )}
        </main>
        {panel && (
          <aside className="room-panel">
            <div className="room-tabs">
              <button
                className={tab === "chat" ? "active" : ""}
                onClick={() => setTab("chat")}
              >
                <MessageSquare />
                Chat
              </button>
              <button
                className={tab === "questions" ? "active" : ""}
                onClick={() => setTab("questions")}
              >
                <Hand />
                Perguntas
              </button>
              <button
                className={tab === "materials" ? "active" : ""}
                onClick={() => setTab("materials")}
              >
                <BookOpen />
                Materiais
              </button>
              <button
                className={tab === "participants" ? "active" : ""}
                onClick={() => setTab("participants")}
              >
                <Users />
                Pessoas
              </button>
            </div>
            {tab === "chat" && (
              <>
                <div className="messages">
                  {messages.length ? (
                    messages
                      .filter((m) => m.type === "chat")
                      .map((m) => (
                        <div key={m.id}>
                          <i>{m.name[0]}</i>
                          <p>
                            <strong>{m.name}</strong>
                            {m.message}
                          </p>
                        </div>
                      ))
                  ) : (
                    <div className="room-empty">Nenhuma mensagem na sala.</div>
                  )}
                </div>
                <form className="chat-input" onSubmit={send}>
                  <input
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    placeholder="Escreva uma mensagem..."
                  />
                  <button>
                    <Send />
                  </button>
                </form>
              </>
            )}
            {tab === "questions" && (
              <div className="panel-empty">
                <Hand />
                <strong>Perguntas da turma</strong>
                <p>Envie uma pergunta ao instrutor.</p>
                <div className="question-list">
                  {messages
                    .filter((m) => m.type === "question")
                    .map((m) => (
                      <div key={m.id}>
                        <b>{m.name}</b>
                        <span>{m.message}</span>
                      </div>
                    ))}
                </div>
                <textarea
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder="Digite sua pergunta"
                />
                <button
                  className="btn small"
                  disabled={!question.trim()}
                  onClick={sendQuestion}
                >
                  Enviar uma pergunta
                </button>
              </div>
            )}
            {tab === "materials" && (
              <div className="materials">
                <h3>Materiais da aula</h3>
                {live.materials.length ? (
                  live.materials.map((material) => (
                    <button
                      key={material.id}
                      onClick={() => getMaterial(material)}
                    >
                      <Download />
                      <span>
                        {material.title}
                        <small>Baixar arquivo</small>
                      </span>
                    </button>
                  ))
                ) : (
                  <p>Nenhum material publicado.</p>
                )}
              </div>
            )}
            {tab === "participants" && (
              <div className="participants-panel">
                <div className="participants-head">
                  <h3>Participantes</h3>
                  <span>
                    {participants.filter((p) => p.online).length} online
                  </span>
                </div>
                {participants.length ? (
                  participants.map((person) => (
                    <div className="participant" key={person.id}>
                      <i>{person.name[0]}</i>
                      <div>
                        <strong>{person.name}</strong>
                        <small>{person.role}</small>
                      </div>
                      <span className={person.online ? "online" : "offline"} />
                    </div>
                  ))
                ) : (
                  <div className="room-empty">
                    Nenhum participante registrado.
                  </div>
                )}
              </div>
            )}
          </aside>
        )}
      </div>
      <footer className="room-controls">
        <div>
          <button className={!mic ? "off" : ""} onClick={() => setMic(!mic)}>
            {mic ? <Mic /> : <MicOff />}
            <span>Microfone</span>
          </button>
          <button className={!cam ? "off" : ""} onClick={() => setCam(!cam)}>
            {cam ? <Video /> : <VideoOff />}
            <span>Câmera</span>
          </button>
        </div>
        <div>
          {(user?.role === "instructor" || user?.role === "admin") && (
            <button
              className={sharing ? "active" : ""}
              onClick={() => setSharing(!sharing)}
            >
              <MonitorUp />
              <span>
                {sharing ? "Parar compartilhamento" : "Compartilhar tela"}
              </span>
            </button>
          )}
          <button
            className={hand ? "active" : ""}
            onClick={() => setHand(!hand)}
          >
            <Hand />
            <span>Levantar mão</span>
          </button>
          <button onClick={() => room.current?.requestFullscreen?.()}>
            <Maximize />
            <span>Tela cheia</span>
          </button>
          <button onClick={() => setPanel(!panel)}>
            {panel ? <PanelRightClose /> : <PanelRightOpen />}
            <span>{panel ? "Ocultar painel" : "Abrir painel"}</span>
          </button>
        </div>
        <div>
          {live.status === "ended" ? (
            <button className="join" onClick={() => nav("/ao-vivo")}>
              Voltar à agenda
            </button>
          ) : !joined ? (
            <button className="join" onClick={join}>
              Entrar na aula
            </button>
          ) : (
            <button className="leave" onClick={leave}>
              <PhoneOff />
              Sair
            </button>
          )}
        </div>
      </footer>
      <Toast message={toast} onClose={() => setToast("")} />
    </div>
  );
}
