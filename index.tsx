import React, { useState, useCallback, FC, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { GoogleGenAI, Modality, GenerateContentResponse } from "@google/genai";
import { createClient, Session, User } from '@supabase/supabase-js';

// --- API & CLIENT INITIALIZATION ---

const API_KEY = process.env.API_KEY;
if (!API_KEY) {
  throw new Error("API_KEY environment variable not set");
}
const ai = new GoogleGenAI({ apiKey: API_KEY });

// IMPORTANT: Add your Supabase Project URL and Anon Key to your environment variables
const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY;

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  throw new Error("Supabase URL and Anon Key must be provided in environment variables.");
}
const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);


// --- HELPER & UI COMPONENTS ---

const Loader: FC<{ inline?: boolean; fullPage?: boolean }> = ({ inline = false, fullPage = false }) => {
  if (fullPage) {
    return <div className="full-page-loader"><div className="spinner"></div></div>;
  }
  return (
    <div className="loader-inline"><div className="spinner"></div></div>
  );
};

const Logo = () => (
    <svg width="80" height="80" viewBox="0 0 100 100" className="logo" aria-label="Semeadores Logo">
        <defs>
            <linearGradient id="gold-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" style={{ stopColor: '#FFD700' }} />
                <stop offset="100%" style={{ stopColor: '#f0c000' }} />
            </linearGradient>
            <filter id="glow">
                <feGaussianBlur stdDeviation="2.5" result="coloredBlur" />
                <feMerge>
                    <feMergeNode in="coloredBlur" />
                    <feMergeNode in="SourceGraphic" />
                </feMerge>
            </filter>
        </defs>
        <rect x="46" y="5" width="8" height="35" fill="url(#gold-gradient)" rx="2" filter="url(#glow)" />
        <rect x="30" y="15" width="40" height="8" fill="url(#gold-gradient)" rx="2" filter="url(#glow)" />
        <path d="M50 95 C 40 75, 60 75, 50 45" stroke="#228B22" strokeWidth="5" fill="none" strokeLinecap="round" />
        <path d="M50 75 C 58 70, 65 75, 65 70" stroke="#32CD32" strokeWidth="4" fill="none" strokeLinecap="round" />
    </svg>
);


// --- GEMINI API HELPER ---

const callGemini = async (model: string, prompt: string, isImage: boolean = false): Promise<string> => {
  try {
    if (isImage) {
        const response : GenerateContentResponse = await ai.models.generateContent({
            model: 'gemini-2.5-flash-image',
            contents: { parts: [{ text: prompt }] },
            config: { responseModalities: [Modality.IMAGE] },
        });
        for (const part of response.candidates[0].content.parts) {
            if (part.inlineData) {
                return `data:image/png;base64,${part.inlineData.data}`;
            }
        }
        throw new Error('Nenhuma imagem encontrada na resposta da IA.');
    }

    const response = await ai.models.generateContent({ model, contents: prompt });
    return response.text;
  } catch (error) {
    console.error("Erro ao chamar a API Gemini:", error);
    return "Ocorreu um erro ao conectar com a IA. Por favor, tente novamente.";
  }
};


// --- AUTHENTICATION PAGES ---

const LoginPage: FC<{ navigateTo: (page: string) => void }> = ({ navigateTo }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      setError(error.message);
    }
    // onAuthStateChange will handle navigation to 'app' on success
    setIsLoading(false);
  };

  return (
    <div className="auth-container">
      <header className="auth-header">
        <Logo />
        <h1>Semeadores</h1>
        <p>Semeando a Palavra do Reino</p>
      </header>
      <form className="auth-form" onSubmit={handleLogin}>
        <h2>Login</h2>
        {error && <div className="auth-error">{error}</div>}
        <div className="input-group">
          <input type="email" placeholder="E-mail" required value={email} onChange={e => setEmail(e.target.value)} aria-label="E-mail"/>
        </div>
        <div className="input-group">
          <input type="password" placeholder="Senha" required value={password} onChange={e => setPassword(e.target.value)} aria-label="Senha"/>
        </div>
        <button type="submit" disabled={isLoading}>{isLoading ? "Entrando..." : "Entrar"}</button>
      </form>
      <div className="auth-switch">
        Não tem uma conta? <button onClick={() => navigateTo('signup')}>Cadastre-se</button>
      </div>
    </div>
  );
};

const SignUpPage: FC<{ navigateTo: (page: string) => void }> = ({ navigateTo }) => {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      setError("As senhas não coincidem.");
      return;
    }
    setIsLoading(true);
    setError(null);
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: fullName } },
    });
    if (error) {
      setError(error.message);
    }
    // onAuthStateChange will handle navigation to 'app' on success
    setIsLoading(false);
  };

  return (
    <div className="auth-container">
      <header className="auth-header">
        <Logo />
        <h1>Criar Conta</h1>
        <p>Junte-se à comunidade Semeadores</p>
      </header>
      <form className="auth-form" onSubmit={handleSignUp}>
        {error && <div className="auth-error">{error}</div>}
        <div className="input-group">
            <input type="text" placeholder="Nome Completo" required value={fullName} onChange={e => setFullName(e.target.value)} aria-label="Nome Completo"/>
        </div>
        <div className="input-group">
            <input type="email" placeholder="E-mail" required value={email} onChange={e => setEmail(e.target.value)} aria-label="E-mail"/>
        </div>
        <div className="input-group">
            <input type="password" placeholder="Senha" required value={password} onChange={e => setPassword(e.target.value)} aria-label="Senha"/>
        </div>
        <div className="input-group">
            <input type="password" placeholder="Confirmar Senha" required value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} aria-label="Confirmar Senha"/>
        </div>
        <button type="submit" disabled={isLoading}>{isLoading ? "Cadastrando..." : "Cadastrar"}</button>
      </form>
      <div className="auth-switch">
        Já tem uma conta? <button onClick={() => navigateTo('login')}>Fazer Login</button>
      </div>
    </div>
  );
};


// --- APPLICATION TABS ---

const HomePage = () => {
    const [phrase, setPhrase] = useState("A semente é a Palavra, o coração é a terra, e o céu é o alvo.");
    const [isLoading, setIsLoading] = useState(false);

    const generatePhrase = useCallback(async () => {
        setIsLoading(true);
        const prompt = "Gere uma frase cristã inspiradora, curta e impactante, em português. Apenas a frase, sem aspas.";
        const result = await callGemini('gemini-2.5-flash', prompt);
        setPhrase(result);
        setIsLoading(false);
    }, []);

    return (
        <div className="home-page">
            <div className="logo-container">
                <Logo />
                <h1>Semeadores</h1>
                <p>Desenvolvido por Alessandro Cabral</p>
            </div>
            <div className="card">
                <div className="phrase-card-content">
                    {isLoading ? <Loader inline /> : <p>"{phrase}"</p>}
                </div>
                <button className="btn" onClick={generatePhrase} disabled={isLoading}>
                    {isLoading ? "Gerando..." : "Receber nova mensagem do céu"}
                </button>
            </div>
        </div>
    );
};

const ReflectionsPage = () => {
    const [reflection, setReflection] = useState("Clique no botão abaixo para gerar uma reflexão inspiradora.");
    const [isLoading, setIsLoading] = useState(false);

    const generateReflection = useCallback(async () => {
        setIsLoading(true);
        const prompt = "Escreva uma reflexão espiritual curta e inspiradora em português, com um tom de sabedoria e conforto. Ideal para um momento de devocional. Formate em parágrafos.";
        const result = await callGemini('gemini-2.5-flash', prompt);
        setReflection(result);
        setIsLoading(false);
    }, []);

    return (
        <div className="reflections-page">
            <header className="page-header">
                <span className="material-symbols-outlined">auto_stories</span>
                Reflexões
            </header>
            <div className="card">
                <div className="reflection-content">
                    {isLoading ? <Loader inline /> : <p>{reflection}</p>}
                </div>
                 <button className="btn" onClick={generateReflection} disabled={isLoading}>
                    {isLoading ? "Gerando..." : "Gerar Reflexão"}
                </button>
            </div>
        </div>
    );
};

const StudiesPage = () => {
    const [theme, setTheme] = useState('');
    const [study, setStudy] = useState(null);
    const [isLoading, setIsLoading] = useState(false);

    const generateStudy = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!theme) return;
        setIsLoading(true);
        setStudy(null);
        const prompt = `Escreva um estudo bíblico completo em português sobre o tema "${theme}". O estudo deve ter a seguinte estrutura, claramente separada: Título, Texto bíblico base, Introdução, Desenvolvimento, e Aplicação prática.`;
        const result = await callGemini('gemini-2.5-pro', prompt);
        
        const lines = result.split('\n');
        const structuredStudy = {
            title: lines.find(l => l.startsWith('Título:'))?.replace('Título:', '').trim() || theme,
            baseText: lines.find(l => l.startsWith('Texto bíblico base:'))?.replace('Texto bíblico base:', '').trim() || '',
            introduction: lines.slice(lines.findIndex(l => l.startsWith('Introdução:')) + 1, lines.findIndex(l => l.startsWith('Desenvolvimento:'))).join('\n').trim(),
            development: lines.slice(lines.findIndex(l => l.startsWith('Desenvolvimento:')) + 1, lines.findIndex(l => l.startsWith('Aplicação prática:'))).join('\n').trim(),
            application: lines.slice(lines.findIndex(l => l.startsWith('Aplicação prática:')) + 1).join('\n').trim()
        };
        setStudy(structuredStudy);
        setIsLoading(false);
    };

    return (
        <div className="studies-page">
            <header className="page-header">
                <span className="material-symbols-outlined">school</span>
                Estudos Bíblicos
            </header>
             <div className="card">
                <form className="study-form" onSubmit={generateStudy}>
                    <input 
                        type="text" 
                        value={theme}
                        onChange={(e) => setTheme(e.target.value)}
                        placeholder="Digite o tema (ex: fé, oração)"
                        aria-label="Tema do estudo bíblico"
                        required
                    />
                    <button type="submit" className="btn" disabled={isLoading}>
                        {isLoading ? "Gerando..." : "Gerar Estudo"}
                    </button>
                </form>
             </div>
             {isLoading && <Loader inline />}
             {study && (
                <div className="card study-content" aria-live="polite">
                    <h2>{study.title}</h2>
                    {study.baseText && <><h3>Texto Base</h3><p><em>{study.baseText}</em></p></>}
                    {study.introduction && <><h3>Introdução</h3><p>{study.introduction}</p></>}
                    {study.development && <><h3>Desenvolvimento</h3><p>{study.development.split('\n').map((p,i) => <React.Fragment key={i}>{p}<br/></React.Fragment>)}</p></>}
                    {study.application && <><h3>Aplicação Prática</h3><p>{study.application}</p></>}
                </div>
             )}
        </div>
    );
};

const ImagesPage = () => {
    const [imageSrc, setImageSrc] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    const generateImage = useCallback(async () => {
        setIsLoading(true);
        setImageSrc('');
        const prompt = "Crie uma imagem cristã inspiradora com uma estética celestial e moderna. Pode incluir elementos como uma cruz dourada brilhante, uma bíblia aberta com luz emanando dela, ou uma paisagem celestial. O estilo deve ser vibrante, de alta qualidade e adequado para compartilhar em redes sociais.";
        const result = await callGemini('', prompt, true);
        setImageSrc(result);
        setIsLoading(false);
    }, []);

    return (
        <div className="images-page">
            <header className="page-header">
                <span className="material-symbols-outlined">photo_camera</span>
                Imagens Gospel
            </header>
            <div className="card image-generator-content">
                <p>Gere uma imagem inspiradora para fortalecer sua fé e compartilhar a Palavra.</p>
                <button className="btn" onClick={generateImage} disabled={isLoading}>
                    {isLoading ? "Gerando..." : "Gerar Imagem"}
                </button>
                <div className="image-container" aria-live="polite">
                    {isLoading && <Loader inline />}
                    {imageSrc && !isLoading && <img src={imageSrc} alt="Imagem cristã gerada por IA" />}
                </div>
            </div>
        </div>
    );
};

const AboutPage: FC<{user: User | null}> = ({ user }) => {
    const handleSignOut = async () => {
        await supabase.auth.signOut();
    };

    return (
        <div className="about-page">
            <header className="page-header">
                <span className="material-symbols-outlined">info</span>
                Quem Somos
            </header>
            <div className="card">
                <Logo />
                <h2>Semeadores</h2>
                {user && <p>Bem-vindo, {user.user_metadata.full_name || user.email}</p>}
                <p>
                    Somos o aplicativo Semeadores — Semeando a Palavra do Reino. Nosso propósito é espalhar a Palavra de Deus, fortalecer a fé e inspirar vidas através de mensagens e conteúdos edificantes criados por Alessandro Cabral.
                </p>
                <div className="social-links" role="navigation" aria-label="Redes Sociais">
                    <a href="#" target="_blank" rel="noopener noreferrer" aria-label="Instagram"><img src="https://img.icons8.com/fluent/48/000000/instagram-new.png" alt=""/></a>
                    <a href="#" target="_blank" rel="noopener noreferrer" aria-label="Facebook"><img src="https://img.icons8.com/fluent/48/000000/facebook-new.png" alt=""/></a>
                    <a href="#" target="_blank" rel="noopener noreferrer" aria-label="YouTube"><img src="https://img.icons8.com/color/48/000000/youtube-play.png" alt=""/></a>
                </div>
                <button className="btn btn-secondary" onClick={handleSignOut}>Sair</button>
            </div>
            <p className="footer-credit">© 2024 Alessandro Cabral</p>
        </div>
    );
}

// --- MAIN APPLICATION STRUCTURE ---

const MainApp: FC<{user: User}> = ({ user }) => {
    const [activeTab, setActiveTab] = useState('home');
    
    const renderContent = () => {
        switch (activeTab) {
            case 'home': return <HomePage />;
            case 'reflections': return <ReflectionsPage />;
            case 'studies': return <StudiesPage />;
            case 'images': return <ImagesPage />;
            case 'about': return <AboutPage user={user}/>;
            default: return <HomePage />;
        }
    };
    
    const navItems = [
        { id: 'home', icon: 'home', label: 'Início' },
        { id: 'reflections', icon: 'auto_stories', label: 'Reflexões' },
        { id: 'studies', icon: 'school', label: 'Estudos' },
        { id: 'images', icon: 'photo_camera', label: 'Imagens' },
        { id: 'about', icon: 'info', label: 'Sobre' },
    ];

    return (
        <div className="main-app">
            <main className="main-content" role="main">
                {renderContent()}
            </main>
            <nav className="bottom-nav" role="navigation" aria-label="Menu principal">
                {navItems.map(item => (
                    <button 
                        key={item.id} 
                        className={`nav-button ${activeTab === item.id ? 'active' : ''}`}
                        onClick={() => setActiveTab(item.id)}
                        aria-current={activeTab === item.id ? 'page' : undefined}
                    >
                        <span className="material-symbols-outlined">{item.icon}</span>
                        {item.label}
                    </button>
                ))}
            </nav>
        </div>
    );
};

const App = () => {
  const [session, setSession] = useState<Session | null>(null);
  const [page, setPage] = useState('loading'); // 'loading', 'login', 'signup', 'app'

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setPage(session ? 'app' : 'login');
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      if (!session) {
        setPage('login');
      } else {
        setPage('app');
      }
    });

    return () => subscription.unsubscribe();
  }, []);
  
  const navigateTo = (targetPage: string) => {
    setPage(targetPage);
  };
  
  const renderPage = () => {
    switch(page) {
      case 'loading': return <Loader fullPage />;
      case 'signup': return <SignUpPage navigateTo={navigateTo} />;
      case 'app': return session ? <MainApp user={session.user} /> : <Loader fullPage />;
      case 'login':
      default: return <LoginPage navigateTo={navigateTo} />;
    }
  };

  return (
    <div className="app-container">
      {renderPage()}
    </div>
  );
};

const container = document.getElementById('root');
if (!container) throw new Error('Root element not found');
const root = createRoot(container);
root.render(<App />);