import React, { useState, useEffect } from 'react';
import { initializeApp } from 'firebase/app';
import {
  getAuth,
  signInAnonymously,
  onAuthStateChanged,
  signInWithCustomToken,
} from 'firebase/auth';
import {
  getFirestore,
  collection,
  addDoc,
  getDocs,
  query,
  orderBy,
  serverTimestamp,
} from 'firebase/firestore';
import {
  ClipboardCheck,
  ChevronRight,
  Download,
  RefreshCcw,
  CheckCircle2,
  Activity,
  Database,
  Lock,
  Unlock,
} from 'lucide-react';

// --- Firebase Initialization ---
const firebaseConfig = {
  apiKey: 'AIzaSyAIlzNNmEwafh4GBHy6u7WjZiWL2svOmTQ',
  authDomain: 'shigoto-shindan676.firebaseapp.com',
  projectId: 'shigoto-shindan676',
  storageBucket: 'shigoto-shindan676.firebasestorage.app',
  messagingSenderId: '286596969174',
  appId: '1:286596969174:web:e4b994edc768e65c7dcf77',
};
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const appId = typeof __app_id !== 'undefined' ? __app_id : 'default-app-id';

// --- Constants & Data ---
// カテゴリ: challenge(革新), harmony(調和), detail(詳細), leadership(統率), stability(安定/堅実), efficiency(効率)
// 順番をカテゴリ順ではなく、ランダムな構成に並べ替えました
const QUESTIONS = [
  // 変更: イノベーター【実験・行動】(C案-1)
  {
    id: 1,
    text: '失敗を恐れて何もしないより、まずは小さく試してみる（実験する）ことを重視する。',
    category: 'challenge',
  },
  // 変更: リーダーシップ【主体性】
  {
    id: 10,
    text: '誰かがやるのを待つより、まず自分が主体となって動き出すことが多い。',
    category: 'leadership',
  },
  // 変更: ストラテジスト【逆算思考】(B案-1)
  {
    id: 16,
    text: '行き当たりばったりではなく、まずゴールから逆算してプロセスを設計してから動く。',
    category: 'efficiency',
  },
  {
    id: 4,
    text: 'チームの雰囲気が良いことが、成果を出すための基盤だと思う。',
    category: 'harmony',
  },
  // 変更: マイスター【探求】(B案-1)
  {
    id: 7,
    text: '『広く浅く』知るよりも、一つの分野を『狭く深く』掘り下げて極めることに価値を感じる。',
    category: 'detail',
  },
  // B案: リスク管理・準備重視
  {
    id: 13,
    text: 'トラブルを未然に防ぐための準備や、リスクの洗い出しには時間をかけたい。',
    category: 'stability',
  },

  // 変更: イノベーター【現状打破】(A案-2)
  {
    id: 2,
    text: '当たり前とされているルールでも、時代や状況に合わなければ変えるべきだと思う。',
    category: 'challenge',
  },
  // 変更: リーダーシップ【巻き込み力】
  {
    id: 11,
    text: '一人で完結する仕事よりも、周囲を巻き込んで大きな成果を出すことに価値を感じる。',
    category: 'leadership',
  },
  // 変更: ストラテジスト【努力の方向性】(A案-2)
  {
    id: 17,
    text: '努力の量（時間）よりも、努力の方向性が合っているかを常に気にしている。',
    category: 'efficiency',
  },
  {
    id: 5,
    text: '困っている人がいれば、自分の作業を止めてでもサポートする。',
    category: 'harmony',
  },
  // 変更: マイスター【スキル研鑽】(B案-2)
  {
    id: 8,
    text: '仕事を通じて、特定のスキルや技術が研ぎ澄まされていく感覚が好きだ。',
    category: 'detail',
  },
  // B案: 立ち止まる勇気
  {
    id: 14,
    text: '勢いで進むよりも、立ち止まって足元を確認する勇気も必要だと思う。',
    category: 'stability',
  },

  // 変更: イノベーター【創造プロセス】(B案-3)
  {
    id: 3,
    text: '正解のない問いに対して、自分なりの答えを導き出すプロセスにやりがいを感じる。',
    category: 'challenge',
  },
  // 変更: リーダーシップ【波及】
  {
    id: 12,
    text: '自分の発言や行動がきっかけとなり、チーム全体が動き出す瞬間にやりがいを感じる。',
    category: 'leadership',
  },
  // 変更: ストラテジスト【全体最適】(C案-3)
  {
    id: 18,
    text: '自分の担当範囲だけでなく、組織全体の流れ（全体最適）を考えて判断することが多い。',
    category: 'efficiency',
  },
  {
    id: 6,
    text: '会議では、対立する意見を調整して着地点を見つけるのが得意だ。',
    category: 'harmony',
  },
  // 変更: マイスター【徹底究明】(B案-3)
  {
    id: 9,
    text: '分からないことや納得いかないことがあれば、根本的な原因まで徹底的に調べないと気が済まない。',
    category: 'detail',
  },
  // B案: プランB・代替案
  {
    id: 15,
    text: '最悪の事態を想定して、事前にプランB（代替案）を用意しておくのが得意だ。',
    category: 'stability',
  },
];

// 5段階評価
const OPTIONS = [
  { label: '非常にあてはまる', score: 5 },
  { label: 'あてはまる', score: 4 },
  { label: 'どちらともいえない', score: 3 },
  { label: 'あまりあてはまらない', score: 2 },
  { label: '全くあてはまらない', score: 1 },
];

// --- Radar Chart Component ---
const RadarChart = ({ scores }) => {
  // SVG Config
  const size = 300;
  const center = size / 2;
  const radius = 100;
  const maxScore = 15; // 3 questions * 5 points

  // Categories definition for chart
  const categories = [
    { key: 'challenge', label: '革新' },
    { key: 'leadership', label: '統率' },
    { key: 'efficiency', label: '効率' },
    { key: 'stability', label: '堅実' }, // ラベルを「安定」から「堅実」に変更
    { key: 'detail', label: '詳細' },
    { key: 'harmony', label: '調和' },
  ];

  // Helper to calculate point coordinates
  const getPoint = (value, index, total) => {
    const angle = (Math.PI * 2 * index) / total - Math.PI / 2;
    const r = (value / maxScore) * radius;
    const x = center + r * Math.cos(angle);
    const y = center + r * Math.sin(angle);
    return { x, y };
  };

  // Generate polygon points
  const points = categories
    .map((cat, i) => {
      const val = scores[cat.key] || 0;
      const { x, y } = getPoint(val, i, categories.length);
      return `${x},${y}`;
    })
    .join(' ');

  // Generate background polygons (grid)
  const grids = [0.2, 0.4, 0.6, 0.8, 1.0].map((scale) => {
    return categories
      .map((_, i) => {
        const angle = (Math.PI * 2 * i) / categories.length - Math.PI / 2;
        const r = radius * scale;
        const x = center + r * Math.cos(angle);
        const y = center + r * Math.sin(angle);
        return `${x},${y}`;
      })
      .join(' ');
  });

  return (
    <div className="flex justify-center my-6">
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="overflow-visible"
      >
        {/* Background Grids */}
        {grids.map((points, i) => (
          <polygon
            key={i}
            points={points}
            fill="none"
            stroke="#e2e8f0"
            strokeWidth="1"
          />
        ))}

        {/* Axes */}
        {categories.map((_, i) => {
          const { x, y } = getPoint(maxScore, i, categories.length);
          return (
            <line
              key={i}
              x1={center}
              y1={center}
              x2={x}
              y2={y}
              stroke="#e2e8f0"
              strokeWidth="1"
            />
          );
        })}

        {/* Labels */}
        {categories.map((cat, i) => {
          // Push labels out a bit further
          const angle = (Math.PI * 2 * i) / categories.length - Math.PI / 2;
          const r = radius + 25;
          const x = center + r * Math.cos(angle);
          const y = center + r * Math.sin(angle);
          return (
            <text
              key={i}
              x={x}
              y={y}
              textAnchor="middle"
              dominantBaseline="middle"
              className="text-xs font-semibold fill-slate-600"
            >
              {cat.label}
            </text>
          );
        })}

        {/* Data Polygon */}
        <polygon
          points={points}
          fill="rgba(37, 99, 235, 0.2)"
          stroke="#2563eb"
          strokeWidth="2"
        />

        {/* Data Points */}
        {categories.map((cat, i) => {
          const val = scores[cat.key] || 0;
          const { x, y } = getPoint(val, i, categories.length);
          return <circle key={i} cx={x} cy={y} r="4" fill="#2563eb" />;
        })}
      </svg>
    </div>
  );
};

// --- Helper Functions ---
const determineType = (answers) => {
  // カテゴリごとのスコアを集計
  const scores = {
    challenge: 0,
    harmony: 0,
    detail: 0,
    leadership: 0,
    stability: 0,
    efficiency: 0,
  };

  Object.keys(answers).forEach((qId) => {
    const question = QUESTIONS.find((q) => q.id === parseInt(qId));
    if (question) {
      scores[question.category] += answers[qId];
    }
  });

  const scoreValues = Object.values(scores);
  const maxScore = Math.max(...scoreValues);
  const minScore = Math.min(...scoreValues);

  // 【変更点】バランサー判定の閾値を「3点以内」に変更
  // これにより、バランサー（調整役）と診断される人が増えます
  const isBalanced = maxScore - minScore <= 3;

  if (isBalanced) {
    return {
      title: 'バランサー（調整役）',
      desc: '特定の偏りがなく、全体的にバランスの取れた能力を発揮します。状況に応じて攻めも守りもこなせる柔軟なマルチプレイヤーです。',
      scores, // チャート描画用
    };
  }

  // 以下、突出したカテゴリがある場合の判定
  const dominantCategories = Object.keys(scores).filter(
    (key) => scores[key] === maxScore
  );

  // 同点の場合はランダムに1つ選出する（バイアス排除）
  const primary =
    dominantCategories[Math.floor(Math.random() * dominantCategories.length)];

  const typeInfo = (() => {
    switch (primary) {
      case 'challenge':
        return {
          title: 'イノベーター（革新者）',
          desc: '未知の領域に挑むことを恐れず、常に新しい可能性を模索する開拓者です。現状維持を良しとせず、ブレイクスルーを生み出す力があります。',
        };
      case 'leadership':
        return {
          title: 'リーダー（統率者）',
          desc: '周囲を巻き込み、力強くゴールへと牽引する頼れる存在です。明確な意思表示と決断力で、チームの方向性を指し示します。',
        };
      case 'harmony':
        return {
          title: 'ハーモナイザー（調和者）',
          desc: '組織の潤滑油となり、メンバー間の信頼関係を構築する共感のプロフェッショナルです。困っている人を放っておけない優しさを持っています。',
        };
      case 'detail':
        return {
          title: 'マイスター（巨匠）',
          desc: '妥協なきこだわりと高い専門性で、圧倒的なクオリティを生み出す職人です。「神は細部に宿る」を体現し、質の高い仕事を完遂します。',
        };
      case 'stability':
        return {
          title: 'リアリスト（現実主義者）',
          desc: '冷静な視点でリスクを見抜き、組織を危険から遠ざける危機管理のプロです。最悪の事態を想定した準備力と慎重さが、チームに確実な成果と安心感をもたらします。',
        };
      case 'efficiency':
        return {
          title: 'ストラテジスト（戦略家）',
          desc: '物事の構造を俯瞰し、最短ルートで成果を出す合理性の達人です。無駄を徹底的に排除し、スマートに仕事をこなします。',
        };
      default:
        return {
          title: 'バランサー（調整役）',
          desc: '特定の偏りがなく、全体的にバランスの取れた能力を発揮します。',
        };
    }
  })();

  return { ...typeInfo, scores };
};

const formatCSV = (data) => {
  // Add BOM for Excel to read Japanese characters correctly
  const bom = '\uFEFF';
  // CSV用に質問をID順（Q1, Q2, ...）にソートしてヘッダーを作成
  const sortedQuestions = [...QUESTIONS].sort((a, b) => a.id - b.id);
  const headers = [
    'ID',
    '日付',
    '診断タイプ',
    ...sortedQuestions.map((q) => `Q${q.id}:${q.text}`),
  ];

  const rows = data.map((item) => {
    const date = item.timestamp
      ? new Date(item.timestamp.seconds * 1000).toLocaleString('ja-JP')
      : 'N/A';
    const answerColumns = sortedQuestions.map((q) => item.answers[q.id] || 0);
    return [item.id, date, item.resultType, ...answerColumns];
  });

  const csvContent = [headers, ...rows].map((e) => e.join(',')).join('\n');
  return bom + csvContent;
};

// --- Main Component ---
export default function WorkDiagnosisApp() {
  const [user, setUser] = useState(null);
  const [step, setStep] = useState('start'); // start, quiz, result
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [result, setResult] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState(null); // success, error
  const [adminMode, setAdminMode] = useState(false);
  const [exportLoading, setExportLoading] = useState(false);

  // 管理者ロック用State
  const [adminUnlocked, setAdminUnlocked] = useState(false);
  const [passwordInput, setPasswordInput] = useState('');
  const [loginError, setLoginError] = useState(false);

  // 【重要】管理者パスワード設定 (必要に応じて変更してください)
  const ADMIN_PASSWORD = 'admin';

  // Auth Initialization
  useEffect(() => {
    const initAuth = async () => {
      if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
        await signInWithCustomToken(auth, __initial_auth_token);
      } else {
        await signInAnonymously(auth);
      }
    };
    initAuth();
    const unsubscribe = onAuthStateChanged(auth, setUser);
    return () => unsubscribe();
  }, []);

  const handleStart = () => {
    setStep('quiz');
    setCurrentQuestionIndex(0);
    setAnswers({});
    setResult(null);
    setSaveStatus(null);
  };

  const handleAnswer = (score) => {
    const questionId = QUESTIONS[currentQuestionIndex].id;
    const newAnswers = { ...answers, [questionId]: score };
    setAnswers(newAnswers);

    if (currentQuestionIndex < QUESTIONS.length - 1) {
      setCurrentQuestionIndex((prev) => prev + 1);
    } else {
      finishDiagnosis(newAnswers);
    }
  };

  const finishDiagnosis = async (finalAnswers) => {
    setIsSaving(true);
    const diagnosisResult = determineType(finalAnswers);
    setResult(diagnosisResult);
    setStep('result');

    // Save to Firestore
    if (user) {
      try {
        await addDoc(
          collection(
            db,
            'artifacts',
            appId,
            'public',
            'data',
            'work_diagnosis'
          ),
          {
            userId: user.uid,
            answers: finalAnswers,
            scores: diagnosisResult.scores, // Save calculated category scores
            resultType: diagnosisResult.title,
            timestamp: serverTimestamp(),
            deviceUserAgent: navigator.userAgent,
          }
        );
        setSaveStatus('success');
      } catch (error) {
        console.error('Error saving document: ', error);
        setSaveStatus('error');
      }
    }
    setIsSaving(false);
  };

  const handleDownloadCSV = async () => {
    if (!user) return;
    setExportLoading(true);
    try {
      const q = query(
        collection(db, 'artifacts', appId, 'public', 'data', 'work_diagnosis')
      );
      const querySnapshot = await getDocs(q);
      const data = querySnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));

      const csvString = formatCSV(data);
      const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      const url = URL.createObjectURL(blob);

      link.setAttribute('href', url);
      link.setAttribute(
        'download',
        `diagnosis_data_${new Date().toISOString().slice(0, 10)}.csv`
      );
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (error) {
      console.error('Error exporting CSV: ', error);
      alert('データのエクスポートに失敗しました。');
    } finally {
      setExportLoading(false);
    }
  };

  const handleAdminLogin = () => {
    if (passwordInput === ADMIN_PASSWORD) {
      setAdminUnlocked(true);
      setLoginError(false);
      setPasswordInput('');
    } else {
      setLoginError(true);
    }
  };

  // --- Render Steps ---

  const renderStart = () => (
    <div className="flex flex-col items-center justify-center h-full p-8 text-center max-w-2xl mx-auto animate-in fade-in zoom-in duration-300">
      <div className="bg-blue-100 p-6 rounded-full mb-8">
        <ClipboardCheck size={64} className="text-blue-600" />
      </div>
      <h1 className="text-4xl font-bold text-slate-800 mb-4">
        仕事の姿勢 診断テスト
      </h1>
      <p className="text-slate-600 mb-8 text-lg leading-relaxed">
        あなたの仕事に対する価値観や行動パターンを分析します。
        <br />
        直感に従って、いくつかの質問にお答えください。
      </p>
      <button
        onClick={handleStart}
        className="group relative inline-flex items-center justify-center px-8 py-4 text-lg font-bold text-white transition-all duration-200 bg-blue-600 font-pj rounded-xl focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-600 hover:bg-blue-700 hover:scale-105 shadow-lg"
      >
        診断を開始する
        <ChevronRight className="ml-2 group-hover:translate-x-1 transition-transform" />
      </button>

      <div className="mt-12 pt-6 border-t border-slate-200 w-full">
        <button
          onClick={() => setAdminMode(!adminMode)}
          className="text-slate-400 text-sm hover:text-slate-600 flex items-center justify-center gap-2 w-full transition-colors"
        >
          <Database size={14} />
          {adminMode
            ? '管理者メニューを閉じる'
            : '管理者メニューを開く（データ出力）'}
        </button>
      </div>

      {adminMode && (
        <div className="mt-4 p-4 bg-slate-50 rounded-lg border border-slate-200 w-full transition-all animate-in fade-in slide-in-from-top-2 duration-200">
          {!adminUnlocked ? (
            // ロック中（パスワード入力画面）
            <div className="flex flex-col gap-3">
              <div className="flex items-center gap-2 text-sm text-slate-600 mb-1">
                <Lock size={16} />
                <span>パスワードを入力してください</span>
              </div>
              <div className="flex gap-2">
                <input
                  type="password"
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleAdminLogin()}
                  className="flex-1 px-3 py-2 border border-slate-300 rounded-md text-sm focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                  placeholder="Password"
                />
                <button
                  onClick={handleAdminLogin}
                  className="px-4 py-2 bg-slate-700 text-white text-sm font-bold rounded-md hover:bg-slate-800 transition-colors"
                >
                  解除
                </button>
              </div>
              {loginError && (
                <p className="text-xs text-red-500 font-bold">
                  パスワードが間違っています
                </p>
              )}
            </div>
          ) : (
            // ロック解除後（ダウンロードボタン）
            <div className="animate-in fade-in zoom-in duration-300">
              <div className="flex items-center gap-2 text-sm text-green-600 mb-3 font-medium">
                <Unlock size={16} />
                <span>管理者認証済み</span>
              </div>
              <p className="text-xs text-slate-500 mb-3">
                全回答データをCSV形式でダウンロードできます（エクセル対応）
              </p>
              <button
                onClick={handleDownloadCSV}
                disabled={exportLoading}
                className="w-full flex items-center justify-center px-4 py-3 bg-slate-800 text-white rounded-md hover:bg-slate-900 disabled:opacity-50 transition-colors font-bold shadow-sm"
              >
                {exportLoading ? (
                  <span className="animate-spin mr-2">⏳</span>
                ) : (
                  <Download size={18} className="mr-2" />
                )}
                CSVデータをダウンロード
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );

  const renderQuiz = () => {
    const question = QUESTIONS[currentQuestionIndex];
    const progress = (currentQuestionIndex / QUESTIONS.length) * 100;

    return (
      <div className="w-full max-w-2xl mx-auto px-4 py-8 h-full flex flex-col">
        {/* Progress Bar */}
        <div className="w-full bg-slate-200 h-2 rounded-full mb-8">
          <div
            className="bg-blue-600 h-2 rounded-full transition-all duration-500 ease-out"
            style={{ width: `${progress}%` }}
          />
        </div>

        <div className="flex-grow flex flex-col justify-center animate-in slide-in-from-right duration-300 key={currentQuestionIndex}">
          <span className="text-blue-600 font-semibold tracking-wide uppercase text-sm mb-2">
            Question {currentQuestionIndex + 1} / {QUESTIONS.length}
          </span>
          <h2 className="text-2xl md:text-3xl font-bold text-slate-800 mb-12 leading-tight">
            {question.text}
          </h2>

          <div className="grid gap-3">
            {OPTIONS.map((option, idx) => (
              <button
                key={idx}
                onClick={() => handleAnswer(option.score)}
                className="w-full text-left px-6 py-4 rounded-xl border-2 border-slate-200 hover:border-blue-500 hover:bg-blue-50 transition-all duration-200 font-medium text-slate-700 hover:text-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-400"
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  };

  const renderResult = () => (
    <div className="w-full max-w-2xl mx-auto px-4 py-8 animate-in zoom-in duration-500">
      <div className="bg-white rounded-2xl shadow-xl overflow-hidden border border-slate-100">
        <div className="bg-gradient-to-r from-blue-600 to-indigo-600 p-8 text-white text-center">
          <Activity size={48} className="mx-auto mb-4 opacity-80" />
          <h2 className="text-xl font-medium opacity-90 mb-2">診断結果</h2>
          <h1 className="text-3xl md:text-4xl font-bold mb-2">
            {result.title}
          </h1>
        </div>

        <div className="p-8">
          <RadarChart scores={result.scores} />

          <div className="mb-8 mt-6">
            <h3 className="text-lg font-bold text-slate-800 mb-3 border-b pb-2">
              タイプの特徴
            </h3>
            <p className="text-slate-600 leading-relaxed text-lg">
              {result.desc}
            </p>
          </div>

          <div className="bg-slate-50 rounded-xl p-6 mb-8 border border-slate-200">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-semibold text-slate-500">
                データ保存状況
              </span>
              {isSaving ? (
                <span className="text-sm text-blue-600 flex items-center gap-1">
                  <span className="animate-spin">◌</span> 保存中...
                </span>
              ) : saveStatus === 'success' ? (
                <span className="text-sm text-green-600 flex items-center gap-1 font-medium">
                  <CheckCircle2 size={16} /> 保存完了
                </span>
              ) : (
                <span className="text-sm text-red-500">保存エラー</span>
              )}
            </div>
            <p className="text-xs text-slate-400">
              回答データは安全にクラウドへ送信されました。
            </p>
          </div>

          <div className="flex justify-center">
            <button
              onClick={handleStart}
              className="w-full sm:w-auto px-8 py-4 border-2 border-slate-200 rounded-xl text-slate-600 font-bold hover:bg-slate-50 hover:border-slate-300 transition-colors flex items-center justify-center"
            >
              <RefreshCcw size={20} className="mr-2" />
              もう一度診断する
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900 flex items-center justify-center">
      {!user ? (
        <div className="flex items-center gap-2 text-slate-500">
          <div className="w-5 h-5 border-2 border-current border-t-transparent rounded-full animate-spin"></div>
          読み込み中...
        </div>
      ) : (
        <>
          {step === 'start' && renderStart()}
          {step === 'quiz' && renderQuiz()}
          {step === 'result' && renderResult()}
        </>
      )}
    </div>
  );
}
