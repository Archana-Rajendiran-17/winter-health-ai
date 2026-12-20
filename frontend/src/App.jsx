import { useEffect, useState } from 'react';
import {
  Snowflake,
  Thermometer,
  Droplets,
  Wind,
  AlertTriangle,
  ShieldCheck,
  Utensils,
  Stethoscope,
  MessageSquare,
  Bell,
  Plus,
  Trash2,
  CheckCircle2,
  Circle,
  Search,
  MapPin,
  TrendingDown,
  UserCheck,
  BarChart3,
  Hospital,
  Mic,
  Volume2,
  PhoneCall,
  ExternalLink,
} from 'lucide-react';
import { api } from './services/api';

const SYMPTOM_OPTIONS = [
  'Runny or stuffy nose',
  'Sore throat',
  'Dry cough',
  'Mild fever / chills',
  'Fatigue',
  'Dry skin / chapped lips',
  'Shortness of breath in cold air',
];

const RISK_FACTOR_OPTIONS = [
  'Asthma or chronic respiratory condition',
  'Older adult (65+)',
  'Cardiovascular condition',
  'Diabetes',
  'Outdoor worker / frequent cold exposure',
  'Weakened immune system',
];

const LANGUAGES = ['English', 'Tamil', 'Hindi', 'Telugu', 'Malayalam', 'Kannada'];

export default function App() {
  const [activeTab, setActiveTab] = useState('assess');
  const [locationInput, setLocationInput] = useState('New York');
  const [weather, setWeather] = useState(null);
  const [weatherLoading, setWeatherLoading] = useState(false);

  // Assessment & Predictive Risk
  const [selectedSymptoms, setSelectedSymptoms] = useState([]);
  const [selectedRisks, setSelectedRisks] = useState([]);
  const [assessment, setAssessment] = useState(null);
  const [assessLoading, setAssessLoading] = useState(false);
  const [predictiveRisk, setPredictiveRisk] = useState(null);
  const [predictLoading, setPredictLoading] = useState(false);

  // Digital Twin
  const [twinForm, setTwinForm] = useState({
    age_group: '26-45',
    food_preference: 'Vegetarian',
    daily_activity: 'Moderate',
    hydration_habits: 'Moderate (4-6 glasses/day)',
  });
  const [digitalTwin, setDigitalTwin] = useState(null);

  // 7-Day Meal Planner
  const [mealForm, setMealForm] = useState({
    diet_preference: 'Vegetarian',
    budget_friendly: true,
    allergies: '',
  });
  const [mealPlan, setMealPlan] = useState(null);
  const [mealLoading, setMealLoading] = useState(false);

  // Analytics & Daily Calendar & Proactive Guardian
  const [analytics, setAnalytics] = useState(null);
  const [notifOpen, setNotifOpen] = useState(false);
  const [checkedDays, setCheckedDays] = useState(['Mon', 'Tue', 'Wed', 'Thu']);
  const [guardianEnabled, setGuardianEnabled] = useState(true);
  const [guardianHistory, setGuardianHistory] = useState([]);
  const [guardianLoading, setGuardianLoading] = useState(false);

  // Symptoms info & Reminders
  const [symptomsInfo, setSymptomsInfo] = useState(null);
  const [reminders, setReminders] = useState([]);
  const [newReminder, setNewReminder] = useState({
    reminder_type: 'hydration',
    title: '',
    time_of_day: '09:00 AM',
    notes: '',
  });

  // Multilingual Chat + Voice
  const [chatLang, setChatLang] = useState('English');
  const [chatMessages, setChatMessages] = useState([
    {
      role: 'assistant',
      text: 'Hello! I am WinterCare AI. Ask me in English, Tamil, Hindi, Telugu, Malayalam, or Kannada about winter health, diet, hydration, or symptoms.',
    },
  ]);
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);

  const loadWeather = async (loc, coords = null) => {
    setWeatherLoading(true);
    try {
      const data = await api.getWeather(loc, coords);
      setWeather(data);
    } catch (err) {
      console.error(err);
    } finally {
      setWeatherLoading(false);
    }
  };

  const handleUseLiveLocation = () => {
    if (!navigator.geolocation) {
      alert('Geolocation is not supported by your browser.');
      return;
    }
    setWeatherLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = { lat: pos.coords.latitude, lon: pos.coords.longitude };
        setLocationInput('Live Location');
        loadWeather('Live Location', coords);
      },
      () => {
        setWeatherLoading(false);
        alert('Unable to access your live location. Please allow location permission or search by city.');
      }
    );
  };

  useEffect(() => {
    loadWeather(locationInput);
    api.getSymptomsInfo().then(setSymptomsInfo).catch(console.error);
    api.getReminders().then(setReminders).catch(console.error);
    api.getAnalytics().then(setAnalytics).catch(console.error);
    api.getGuardianHistory().then(setGuardianHistory).catch(console.error);
  }, []);

  const toggleItem = (list, setList, item) => {
    setList(list.includes(item) ? list.filter((i) => i !== item) : [...list, item]);
  };

  const handleRunGuardian = async () => {
    if (!weather) return;
    setGuardianLoading(true);
    try {
      const entry = await api.runGuardianCheck({
        location: weather.location,
        lat: weather.lat,
        lon: weather.lon,
        risk_factors: selectedRisks,
        symptoms: selectedSymptoms,
      });
      setGuardianHistory((prev) => [entry, ...prev]);
    } finally {
      setGuardianLoading(false);
    }
  };

  const handleAssess = async () => {
    if (!weather) return;
    setAssessLoading(true);
    try {
      const res = await api.assessHealth({
        location: weather.location,
        temperature_c: weather.temperature_c,
        humidity: weather.humidity,
        weather_condition: weather.condition,
        symptoms: selectedSymptoms,
        risk_factors: selectedRisks,
      });
      setAssessment(res);
    } finally {
      setAssessLoading(false);
    }
  };

  const handlePredictRisk = async () => {
    if (!weather) return;
    setPredictLoading(true);
    try {
      const res = await api.predictRisk({
        location: weather.location,
        lat: weather.lat,
        lon: weather.lon,
        risk_factors: selectedRisks,
        symptoms: selectedSymptoms,
      });
      setPredictiveRisk(res);
    } finally {
      setPredictLoading(false);
    }
  };

  const handleBuildTwin = async () => {
    const res = await api.buildDigitalTwin({
      ...twinForm,
      health_conditions: selectedRisks,
      previous_symptoms: selectedSymptoms,
      temperature_c: weather?.temperature_c ?? 10,
      humidity: weather?.humidity ?? 50,
    });
    setDigitalTwin(res);
  };

  const handleGenerateMealPlan = async () => {
    setMealLoading(true);
    try {
      const allergies = mealForm.allergies
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const res = await api.generateMealPlan({
        diet_preference: mealForm.diet_preference,
        budget_friendly: mealForm.budget_friendly,
        allergies,
        temperature_c: weather?.temperature_c ?? 10,
      });
      setMealPlan(res);
    } finally {
      setMealLoading(false);
    }
  };

  const handleVoiceInput = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert('Voice input is not supported in this browser.');
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.lang =
      chatLang === 'Tamil'
        ? 'ta-IN'
        : chatLang === 'Hindi'
        ? 'hi-IN'
        : chatLang === 'Telugu'
        ? 'te-IN'
        : chatLang === 'Malayalam'
        ? 'ml-IN'
        : chatLang === 'Kannada'
        ? 'kn-IN'
        : 'en-US';
    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      setChatInput(transcript);
    };
    recognition.start();
  };

  const speakText = (text) => {
    if (!window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    window.speechSynthesis.speak(utterance);
  };

  const handleSendChat = async (e) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    const userMsg = chatInput.trim();
    setChatMessages((prev) => [...prev, { role: 'user', text: userMsg }]);
    setChatInput('');
    setChatLoading(true);
    try {
      const res = await api.sendChat({
        message: userMsg,
        language: chatLang,
        location: weather?.location,
        temperature_c: weather?.temperature_c,
        humidity: weather?.humidity,
      });
      setChatMessages((prev) => [
        ...prev,
        { role: 'assistant', text: res.reply, meta: `${res.language} • ${res.generated_by}` },
      ]);
    } catch {
      setChatMessages((prev) => [
        ...prev,
        { role: 'assistant', text: 'Sorry, I could not process that request right now.' },
      ]);
    } finally {
      setChatLoading(false);
    }
  };

  const handleAddReminder = async (e) => {
    e.preventDefault();
    if (!newReminder.title.trim()) return;
    const created = await api.createReminder(newReminder);
    setReminders((prev) => [...prev, created]);
    setNewReminder({ reminder_type: 'hydration', title: '', time_of_day: '09:00 AM', notes: '' });
  };

  const handleToggleReminder = async (id) => {
    const updated = await api.toggleReminder(id);
    setReminders((prev) => prev.map((r) => (r.id === id ? updated : r)));
  };

  const handleDeleteReminder = async (id) => {
    await api.deleteReminder(id);
    setReminders((prev) => prev.filter((r) => r.id !== id));
  };

  const mapQueryLocation = encodeURIComponent(weather?.location || locationInput || 'Bangalore');
  const activeAlerts = weather?.alerts?.length ? weather.alerts : weather?.alert ? [weather.alert] : [];
  const wellnessScore = analytics
    ? Math.round((analytics.summary.hydration_goal_pct + analytics.summary.reminders_completed_pct) / 2)
    : 78;

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 text-slate-100">
      {/* Header */}
      <header className="border-b border-slate-800/80 bg-slate-950/70 backdrop-blur sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-4 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-sky-500/15 border border-sky-400/30 text-sky-400">
              <Snowflake className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-white">WinterCare AI</h1>
              <p className="text-xs text-slate-400">
                Predictive Winter Health • AWS Bedrock, Lambda & DynamoDB
              </p>
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              loadWeather(locationInput);
            }}
            className="flex flex-wrap items-center gap-2"
          >
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={locationInput}
                onChange={(e) => setLocationInput(e.target.value)}
                placeholder="Enter city..."
                className="pl-9 pr-3 py-2 text-sm rounded-lg bg-slate-900 border border-slate-700 text-slate-100 focus:outline-none focus:border-sky-500"
              />
            </div>
            <button
              type="submit"
              disabled={weatherLoading}
              className="px-4 py-2 text-sm font-medium rounded-lg bg-sky-600 hover:bg-sky-500 text-white transition disabled:opacity-50"
            >
              {weatherLoading ? 'Loading...' : 'Update Weather'}
            </button>
            <button
              type="button"
              onClick={handleUseLiveLocation}
              disabled={weatherLoading}
              className="flex items-center gap-1.5 px-3 py-2 text-sm font-medium rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-sky-300 transition disabled:opacity-50"
            >
              <MapPin className="w-4 h-4" />
              Live Location
            </button>
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen(!notifOpen)}
                className="relative p-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200"
                title="Notification Center"
              >
                <Bell className="w-4 h-4" />
                {activeAlerts.length > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-red-500 text-[10px] font-bold flex items-center justify-center text-white">
                    {activeAlerts.length}
                  </span>
                )}
              </button>
              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 p-3 rounded-xl bg-slate-900 border border-slate-700 shadow-2xl z-30 space-y-2">
                  <div className="text-xs font-semibold text-white border-b border-slate-800 pb-1.5">
                    Notification Center
                  </div>
                  {activeAlerts.length === 0 ? (
                    <p className="text-xs text-slate-400">No active weather alerts.</p>
                  ) : (
                    activeAlerts.map((a, i) => (
                      <div key={i} className="p-2 rounded-lg bg-slate-950 border border-slate-800 text-xs">
                        <div className="font-semibold text-amber-300">{a.title}</div>
                        <div className="text-slate-400 mt-0.5">{a.message}</div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          </form>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-6 space-y-6">
        {/* Live Weather & Multi-Alert System */}
        {weather && (
          <section className="space-y-3">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800">
                <div className="flex items-center gap-2 text-slate-400 text-xs mb-1">
                  <Thermometer className="w-4 h-4 text-sky-400" />
                  <span>Temperature ({weather.location})</span>
                </div>
                <div className="text-2xl font-bold text-white">{weather.temperature_c}°C</div>
                <div className="text-xs text-slate-400">Feels like {weather.feels_like_c}°C</div>
              </div>

              <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800">
                <div className="flex items-center gap-2 text-slate-400 text-xs mb-1">
                  <Droplets className="w-4 h-4 text-cyan-400" />
                  <span>Humidity</span>
                </div>
                <div className="text-2xl font-bold text-white">{weather.humidity}%</div>
                <div className="text-xs text-slate-400">
                  {weather.humidity < 35 ? 'Dry air' : weather.humidity >= 85 ? 'High humidity' : 'Comfortable'}
                </div>
              </div>

              <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800">
                <div className="flex items-center gap-2 text-slate-400 text-xs mb-1">
                  <Snowflake className="w-4 h-4 text-indigo-400" />
                  <span>Condition & AQI</span>
                </div>
                <div className="text-lg font-semibold text-white truncate">{weather.condition}</div>
                <div className="text-xs text-slate-400">US AQI: {weather.aqi ?? 'N/A'}</div>
              </div>

              <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800">
                <div className="flex items-center gap-2 text-slate-400 text-xs mb-1">
                  <Wind className="w-4 h-4 text-teal-400" />
                  <span>Wind Speed</span>
                </div>
                <div className="text-2xl font-bold text-white">{weather.wind_kph} km/h</div>
                <div className="text-xs text-slate-400">Wind chill factor</div>
              </div>
            </div>

            {(weather.alerts?.length ? weather.alerts : weather.alert ? [weather.alert] : []).map((al, idx) => (
              <div
                key={idx}
                className={`p-3.5 rounded-xl border flex items-start gap-3 ${
                  al.level === 'emergency'
                    ? 'bg-red-950/60 border-red-500/50 text-red-100'
                    : al.level === 'warning'
                    ? 'bg-amber-950/50 border-amber-500/40 text-amber-100'
                    : 'bg-sky-950/50 border-sky-500/40 text-sky-100'
                }`}
              >
                <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
                <div>
                  <h3 className="font-semibold text-sm">{al.title}</h3>
                  <p className="text-xs opacity-90 mt-0.5">{al.message}</p>
                </div>
              </div>
            ))}
          </section>
        )}

        {/* Wellness Score + 72h Forecast Timeline + Daily Wellness Calendar */}
        <section className="grid md:grid-cols-12 gap-4">
          <div className="md:col-span-3 p-4 rounded-2xl bg-slate-900/90 border border-slate-800 flex items-center gap-4">
            <div
              className="w-16 h-16 rounded-full flex items-center justify-center shrink-0"
              style={{
                background: `conic-gradient(#38bdf8 ${wellnessScore * 3.6}deg, #1e293b 0deg)`,
              }}
            >
              <div className="w-12 h-12 rounded-full bg-slate-950 flex items-center justify-center text-sm font-bold text-white">
                {wellnessScore}%
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-400">Wellness Score</div>
              <div className="text-sm font-semibold text-white">Daily Activity</div>
              <div className="text-[11px] text-emerald-400">Hydration & Reminders</div>
            </div>
          </div>

          <div className="md:col-span-5 p-4 rounded-2xl bg-slate-900/90 border border-slate-800">
            <div className="text-xs font-semibold text-slate-300 mb-2">24–72h Weather Forecast Timeline</div>
            <div className="grid grid-cols-3 gap-2">
              {(weather?.forecast_72h || []).slice(0, 3).map((d) => (
                <div key={d.date} className="p-2 rounded-lg bg-slate-950 border border-slate-800 text-center">
                  <div className="text-[10px] text-slate-400">{d.date}</div>
                  <div className="text-xs font-bold text-white mt-0.5">{d.temp_min_c}° / {d.temp_max_c}°</div>
                  <div className="text-[10px] text-sky-300 truncate">{d.condition}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="md:col-span-4 p-4 rounded-2xl bg-slate-900/90 border border-slate-800">
            <div className="text-xs font-semibold text-slate-300 mb-2">Daily Wellness Calendar</div>
            <div className="grid grid-cols-7 gap-1.5">
              {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day) => {
                const done = checkedDays.includes(day);
                return (
                  <button
                    key={day}
                    onClick={() => toggleItem(checkedDays, setCheckedDays, day)}
                    className={`py-2 rounded-lg text-[11px] font-medium border transition ${
                      done
                        ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
                        : 'bg-slate-950 border-slate-800 text-slate-400'
                    }`}
                  >
                    {day}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Navigation Tabs */}
        <nav className="flex flex-wrap gap-2 border-b border-slate-800 pb-3">
          {[
            { id: 'assess', label: 'Winter Risk & Guidance', icon: ShieldCheck },
            { id: 'guardian', label: 'Proactive Guardian', icon: Bell },
            { id: 'predictive', label: 'Predictive Risk (72h)', icon: TrendingDown },
            { id: 'twin', label: 'Wellness Digital Twin', icon: UserCheck },
            { id: 'diet', label: '7-Day Diet Planner', icon: Utensils },
            { id: 'analytics', label: 'Health Analytics', icon: BarChart3 },
            { id: 'chat', label: 'Multilingual AI Chat', icon: MessageSquare },
            { id: 'reminders', label: 'Reminders', icon: Bell },
            { id: 'nearby', label: 'Nearby Healthcare', icon: Hospital },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs sm:text-sm font-medium transition ${
                  active ? 'bg-sky-600 text-white' : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
                }`}
              >
                <Icon className="w-4 h-4" />
                {tab.label}
              </button>
            );
          })}
        </nav>

        {/* Tab: Proactive Winter Wellness Guardian */}
        {activeTab === 'guardian' && (
          <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-semibold text-white">
                  AI Winter Wellness Guardian — Proactive Mode
                </h2>
                <p className="text-xs text-slate-400">
                  Periodically monitors weather via AWS Lambda, detects changes, generates Bedrock guidance, and updates your wellness history.
                </p>
              </div>
              <div className="flex items-center gap-3">
                <label className="flex items-center gap-2 text-xs text-slate-300">
                  <input
                    type="checkbox"
                    checked={guardianEnabled}
                    onChange={(e) => setGuardianEnabled(e.target.checked)}
                  />
                  Proactive Mode {guardianEnabled ? 'ON' : 'OFF'}
                </label>
                <button
                  onClick={handleRunGuardian}
                  disabled={guardianLoading || !weather}
                  className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-sm font-semibold disabled:opacity-50"
                >
                  {guardianLoading ? 'Checking Weather...' : 'Run Proactive Check Now'}
                </button>
              </div>
            </div>

            <div className="space-y-3">
              {guardianHistory.map((item) => (
                <div key={item.id} className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-sky-300">{item.trigger}</span>
                    <span className="text-slate-400">{item.timestamp} • {item.status}</span>
                  </div>
                  <div className="text-xs text-amber-300">{item.weather_change}</div>
                  <p className="text-sm text-slate-200">{item.recommendation}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tab 1: Winter Risk & Guidance */}
        {activeTab === 'assess' && (
          <div className="grid md:grid-cols-12 gap-6">
            <div className="md:col-span-5 space-y-5 p-5 rounded-2xl bg-slate-900/80 border border-slate-800">
              <div>
                <h2 className="text-base font-semibold text-white">1. Current Symptoms</h2>
                <div className="flex flex-wrap gap-2 mt-2">
                  {SYMPTOM_OPTIONS.map((s) => (
                    <button
                      key={s}
                      onClick={() => toggleItem(selectedSymptoms, setSelectedSymptoms, s)}
                      className={`px-3 py-1.5 rounded-full text-xs border transition ${
                        selectedSymptoms.includes(s)
                          ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                          : 'bg-slate-950 border-slate-700 text-slate-300'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <h2 className="text-base font-semibold text-white">2. Health Risk Factors</h2>
                <div className="flex flex-wrap gap-2 mt-2">
                  {RISK_FACTOR_OPTIONS.map((r) => (
                    <button
                      key={r}
                      onClick={() => toggleItem(selectedRisks, setSelectedRisks, r)}
                      className={`px-3 py-1.5 rounded-full text-xs border transition ${
                        selectedRisks.includes(r)
                          ? 'bg-indigo-500/20 border-indigo-400 text-indigo-200'
                          : 'bg-slate-950 border-slate-700 text-slate-300'
                      }`}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </div>
              <button
                onClick={handleAssess}
                disabled={assessLoading || !weather}
                className="w-full py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-semibold text-sm transition disabled:opacity-50"
              >
                {assessLoading ? 'Generating Guidance...' : 'Generate Winter Health Guidance'}
              </button>
            </div>

            <div className="md:col-span-7">
              {!assessment ? (
                <div className="h-full min-h-[280px] flex flex-col items-center justify-center p-8 rounded-2xl bg-slate-900/40 border border-dashed border-slate-800 text-center">
                  <ShieldCheck className="w-10 h-10 text-sky-400/70 mb-3" />
                  <p className="text-sm text-slate-300">Select symptoms & risk factors to generate personalized winter guidance.</p>
                </div>
              ) : (
                <div className="space-y-4 p-5 rounded-2xl bg-slate-900/80 border border-slate-800">
                  <div className="flex items-center justify-between">
                    <span className="text-xs uppercase text-slate-400">Guidance Level</span>
                    <span className="px-3 py-1 rounded-full text-xs font-semibold bg-sky-500/20 text-sky-300">
                      {assessment.guidance_level}
                    </span>
                  </div>
                  <p className="text-sm text-slate-200">{assessment.summary}</p>
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800">
                      <h4 className="text-xs font-semibold text-sky-300 uppercase mb-2">Precautions</h4>
                      <ul className="space-y-1 text-xs text-slate-300 list-disc pl-4">
                        {assessment.weather_precautions.map((p, i) => <li key={i}>{p}</li>)}
                      </ul>
                    </div>
                    <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800">
                      <h4 className="text-xs font-semibold text-emerald-300 uppercase mb-2">Food Suggestions</h4>
                      <ul className="space-y-1 text-xs text-slate-300 list-disc pl-4">
                        {assessment.food_suggestions.map((f, i) => <li key={i}>{f}</li>)}
                      </ul>
                    </div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-red-950/30 border border-red-500/30">
                    <h4 className="text-xs font-semibold text-red-300 uppercase mb-1">When to Seek Medical Attention</h4>
                    <ul className="space-y-1 text-xs text-red-100/90 list-disc pl-4">
                      {assessment.seek_medical_attention.map((m, i) => <li key={i}>{m}</li>)}
                    </ul>
                  </div>
                  <p className="text-[11px] text-slate-400">{assessment.disclaimer}</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Tab 2: Predictive Winter Health Risk (24-72h) */}
        {activeTab === 'predictive' && (
          <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-semibold text-white">AI Predictive Winter Health Risk (24–72 Hours)</h2>
                <p className="text-xs text-slate-400">
                  Analyzes upcoming 72-hour forecasts, sudden temperature drops, and respiratory triggers.
                </p>
              </div>
              <button
                onClick={handlePredictRisk}
                disabled={predictLoading || !weather}
                className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-sm font-semibold"
              >
                {predictLoading ? 'Analyzing Forecast...' : 'Analyze 72-Hour Forecast'}
              </button>
            </div>

            {predictiveRisk && (
              <div className="space-y-4">
                <div className="p-4 rounded-xl bg-amber-950/40 border border-amber-500/40">
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-semibold text-amber-200">⚠️ Winter Health Advisory ({predictiveRisk.advisory_level})</span>
                    <span className="text-xs text-amber-300">Max 72h Drop: {predictiveRisk.temp_drop_c}°C</span>
                  </div>
                  <p className="text-sm text-amber-100">{predictiveRisk.headline}</p>
                  <ul className="mt-3 space-y-1 text-xs text-amber-100/90 list-disc pl-5">
                    {predictiveRisk.recommendations.map((r, i) => <li key={i}>{r}</li>)}
                  </ul>
                </div>

                <div className="grid sm:grid-cols-3 gap-3">
                  {predictiveRisk.forecast_summary.map((d) => (
                    <div key={d.date} className="p-4 rounded-xl bg-slate-950 border border-slate-800">
                      <div className="text-xs text-slate-400">{d.date}</div>
                      <div className="text-lg font-bold text-white mt-1">{d.temp_min_c}°C – {d.temp_max_c}°C</div>
                      <div className="text-xs text-sky-300 mt-1">{d.condition} • {d.humidity_mean}% RH</div>
                    </div>
                  ))}
                </div>
                <p className="text-[11px] text-slate-400">{predictiveRisk.disclaimer}</p>
              </div>
            )}
          </div>
        )}

        {/* Tab 3: Personalized Health Digital Twin */}
        {activeTab === 'twin' && (
          <div className="grid md:grid-cols-12 gap-6">
            <div className="md:col-span-4 p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-3">
              <h2 className="text-base font-semibold text-white">Your Wellness Inputs</h2>
              <label className="block text-xs text-slate-400">Age Group</label>
              <select
                value={twinForm.age_group}
                onChange={(e) => setTwinForm({ ...twinForm, age_group: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-lg bg-slate-950 border border-slate-700"
              >
                <option value="Under 18">Under 18</option>
                <option value="18-25">18-25</option>
                <option value="26-45">26-45</option>
                <option value="46-64">46-64</option>
                <option value="65+">65+</option>
              </select>

              <label className="block text-xs text-slate-400">Daily Activity</label>
              <select
                value={twinForm.daily_activity}
                onChange={(e) => setTwinForm({ ...twinForm, daily_activity: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-lg bg-slate-950 border border-slate-700"
              >
                <option value="Sedentary">Sedentary</option>
                <option value="Moderate">Moderate</option>
                <option value="Active">Active</option>
              </select>

              <label className="block text-xs text-slate-400">Hydration Habits</label>
              <select
                value={twinForm.hydration_habits}
                onChange={(e) => setTwinForm({ ...twinForm, hydration_habits: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-lg bg-slate-950 border border-slate-700"
              >
                <option value="Low (1-3 glasses/day)">Low (1-3 glasses/day)</option>
                <option value="Moderate (4-6 glasses/day)">Moderate (4-6 glasses/day)</option>
                <option value="Good (7+ glasses/day)">Good (7+ glasses/day)</option>
              </select>

              <button
                onClick={handleBuildTwin}
                className="w-full py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-sm font-semibold"
              >
                Build Winter Wellness Profile
              </button>
            </div>

            <div className="md:col-span-8 p-5 rounded-2xl bg-slate-900/80 border border-slate-800">
              <h2 className="text-base font-semibold text-white mb-3">Your Winter Wellness Profile</h2>
              {!digitalTwin ? (
                <p className="text-xs text-slate-400">Click "Build Winter Wellness Profile" to generate your personalized summary.</p>
              ) : (
                <div className="space-y-3">
                  <table className="w-full text-left text-sm border-collapse">
                    <thead>
                      <tr className="border-b border-slate-800 text-xs text-slate-400">
                        <th className="py-2">Parameter</th>
                        <th className="py-2">Status</th>
                        <th className="py-2">Details</th>
                      </tr>
                    </thead>
                    <tbody>
                      {digitalTwin.profile_rows.map((row) => (
                        <tr key={row.parameter} className="border-b border-slate-800/60">
                          <td className="py-2.5 font-medium text-white">{row.parameter}</td>
                          <td className="py-2.5 text-sky-300 font-semibold">{row.status}</td>
                          <td className="py-2.5 text-xs text-slate-400">{row.note}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <p className="text-[11px] text-slate-400">{digitalTwin.disclaimer}</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Tab 4: 7-Day Winter Diet Planner */}
        {activeTab === 'diet' && (
          <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-5">
            <div className="flex flex-wrap items-end gap-4">
              <div>
                <label className="block text-xs text-slate-400 mb-1">Preference</label>
                <select
                  value={mealForm.diet_preference}
                  onChange={(e) => setMealForm({ ...mealForm, diet_preference: e.target.value })}
                  className="px-3 py-2 text-sm rounded-lg bg-slate-950 border border-slate-700"
                >
                  <option value="Vegetarian">Vegetarian</option>
                  <option value="Non-Vegetarian">Non-Vegetarian</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Allergies (comma separated)</label>
                <input
                  type="text"
                  placeholder="e.g. dairy, nuts"
                  value={mealForm.allergies}
                  onChange={(e) => setMealForm({ ...mealForm, allergies: e.target.value })}
                  className="px-3 py-2 text-sm rounded-lg bg-slate-950 border border-slate-700"
                />
              </div>
              <label className="flex items-center gap-2 text-xs text-slate-300 pb-2">
                <input
                  type="checkbox"
                  checked={mealForm.budget_friendly}
                  onChange={(e) => setMealForm({ ...mealForm, budget_friendly: e.target.checked })}
                />
                Budget-friendly
              </label>
              <button
                onClick={handleGenerateMealPlan}
                disabled={mealLoading}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold"
              >
                {mealLoading ? 'Generating...' : 'Generate My 7-Day Winter Diet Plan'}
              </button>
            </div>

            {mealPlan && (
              <div className="space-y-4 overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm border-collapse">
                  <thead>
                    <tr className="border-b border-slate-800 text-slate-400">
                      <th className="py-2 pr-3">Day</th>
                      <th className="py-2 pr-3">Breakfast</th>
                      <th className="py-2 pr-3">Lunch</th>
                      <th className="py-2 pr-3">Evening</th>
                      <th className="py-2">Dinner</th>
                    </tr>
                  </thead>
                  <tbody>
                    {mealPlan.plan.map((d) => (
                      <tr key={d.day} className="border-b border-slate-800/60">
                        <td className="py-2.5 pr-3 font-semibold text-sky-300">{d.day}</td>
                        <td className="py-2.5 pr-3">{d.breakfast}</td>
                        <td className="py-2.5 pr-3">{d.lunch}</td>
                        <td className="py-2.5 pr-3">{d.evening}</td>
                        <td className="py-2.5">{d.dinner}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <div className="text-xs text-emerald-300">
                  Seasonal Produce: {mealPlan.seasonal_produce.join(' • ')}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Tab 5: Health Report & Wellness Analytics */}
        {activeTab === 'analytics' && analytics && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800">
                <div className="text-xs text-slate-400">Hydration Goal</div>
                <div className="text-2xl font-bold text-cyan-400">{analytics.summary.hydration_goal_pct}%</div>
              </div>
              <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800">
                <div className="text-xs text-slate-400">Symptom Entries</div>
                <div className="text-2xl font-bold text-amber-400">{analytics.summary.symptom_entries}</div>
              </div>
              <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800">
                <div className="text-xs text-slate-400">Reminders Completed</div>
                <div className="text-2xl font-bold text-emerald-400">{analytics.summary.reminders_completed_pct}%</div>
              </div>
              <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800">
                <div className="text-xs text-slate-400">Weather Alerts</div>
                <div className="text-2xl font-bold text-sky-400">{analytics.summary.weather_alerts_received}</div>
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800">
              <h3 className="text-sm font-semibold text-white mb-4">Weekly Hydration & Temperature Trend</h3>
              <div className="grid grid-cols-7 gap-3 items-end h-44 pt-4">
                {analytics.weekly_series.map((item) => (
                  <div key={item.day} className="flex flex-col items-center gap-1 h-full justify-end">
                    <span className="text-[10px] text-cyan-300">{item.hydration_pct}%</span>
                    <div
                      className="w-full max-w-[36px] rounded-t-lg bg-gradient-to-t from-sky-600 to-cyan-400 transition-all"
                      style={{ height: `${item.hydration_pct}%` }}
                    />
                    <span className="text-xs text-slate-300">{item.day}</span>
                    <span className="text-[10px] text-slate-500">{item.temp_c}°C</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Tab 6: Multilingual AI Health Assistant */}
        {activeTab === 'chat' && (
          <div className="rounded-2xl bg-slate-900/80 border border-slate-800 overflow-hidden flex flex-col h-[520px]">
            <div className="p-3 border-b border-slate-800 flex items-center justify-between bg-slate-950/60">
              <span className="text-xs font-medium text-slate-300">Language:</span>
              <select
                value={chatLang}
                onChange={(e) => setChatLang(e.target.value)}
                className="px-3 py-1.5 text-xs rounded-lg bg-slate-900 border border-slate-700 text-slate-100"
              >
                {LANGUAGES.map((l) => (
                  <option key={l} value={l}>{l}</option>
                ))}
              </select>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {chatMessages.map((m, idx) => (
                <div key={idx} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div
                    className={`max-w-[80%] px-4 py-2.5 rounded-2xl text-sm ${
                      m.role === 'user' ? 'bg-sky-600 text-white' : 'bg-slate-800 text-slate-100'
                    }`}
                  >
                    <p>{m.text}</p>
                    <div className="flex items-center justify-between gap-3 mt-1">
                      {m.meta && <span className="text-[10px] text-slate-400">{m.meta}</span>}
                      {m.role === 'assistant' && (
                        <button
                          onClick={() => speakText(m.text)}
                          className="text-sky-300 hover:text-sky-200"
                          title="Read aloud"
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
              {chatLoading && <div className="text-xs text-slate-400 italic">WinterCare AI is thinking...</div>}
            </div>
            <form onSubmit={handleSendChat} className="p-3 border-t border-slate-800 flex gap-2">
              <button
                type="button"
                onClick={handleVoiceInput}
                title="Voice input"
                className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-300"
              >
                <Mic className="w-4 h-4" />
              </button>
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder={`Ask in ${chatLang}...`}
                className="flex-1 px-3 py-2 text-sm rounded-lg bg-slate-950 border border-slate-700 text-slate-100"
              />
              <button
                type="submit"
                disabled={chatLoading}
                className="px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-sm font-medium"
              >
                Send
              </button>
            </form>
          </div>
        )}

        {/* Tab 7: Medicine & Hydration Reminders */}
        {activeTab === 'reminders' && (
          <div className="grid md:grid-cols-12 gap-6">
            <form onSubmit={handleAddReminder} className="md:col-span-4 p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-3 h-fit">
              <h3 className="text-base font-semibold text-white">Add Reminder</h3>
              <select
                value={newReminder.reminder_type}
                onChange={(e) => setNewReminder({ ...newReminder, reminder_type: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-lg bg-slate-950 border border-slate-700"
              >
                <option value="hydration">Hydration Reminder</option>
                <option value="medicine">Prescribed Medicine Reminder</option>
              </select>
              <input
                type="text"
                placeholder="Reminder title"
                value={newReminder.title}
                onChange={(e) => setNewReminder({ ...newReminder, title: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-lg bg-slate-950 border border-slate-700"
                required
              />
              <input
                type="text"
                placeholder="Time (e.g., 08:00 AM)"
                value={newReminder.time_of_day}
                onChange={(e) => setNewReminder({ ...newReminder, time_of_day: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-lg bg-slate-950 border border-slate-700"
              />
              <input
                type="text"
                placeholder="Clinician-prescribed instructions"
                value={newReminder.notes}
                onChange={(e) => setNewReminder({ ...newReminder, notes: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-lg bg-slate-950 border border-slate-700"
              />
              <button type="submit" className="w-full flex items-center justify-center gap-2 py-2 rounded-lg bg-sky-600 text-white text-sm font-medium">
                <Plus className="w-4 h-4" /> Save Reminder
              </button>
            </form>
            <div className="md:col-span-8 space-y-3">
              {reminders.map((r) => (
                <div key={r.id} className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 flex items-center justify-between">
                  <div className="flex items-start gap-3">
                    <button onClick={() => handleToggleReminder(r.id)} className="mt-0.5 text-sky-400">
                      {r.completed ? <CheckCircle2 className="w-5 h-5" /> : <Circle className="w-5 h-5" />}
                    </button>
                    <div>
                      <span className={`text-sm font-medium ${r.completed ? 'line-through text-slate-500' : 'text-white'}`}>
                        {r.title}
                      </span>
                      <div className="text-xs text-slate-400">{r.time_of_day} {r.notes ? `• ${r.notes}` : ''}</div>
                    </div>
                  </div>
                  <button onClick={() => handleDeleteReminder(r.id)} className="text-slate-500 hover:text-red-400">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tab 8: Nearby Healthcare Assistance */}
        {activeTab === 'nearby' && (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-red-950/60 border border-red-500/50 text-red-100 flex items-start gap-3">
              <PhoneCall className="w-5 h-5 shrink-0 mt-0.5" />
              <div>
                <h3 className="font-semibold text-sm">Emergency Guidance</h3>
                <p className="text-xs mt-0.5">
                  For severe breathing difficulty, chest pain, or blue lips, seek immediate emergency medical care
                  (call <strong>112</strong> / <strong>108</strong> in India or <strong>911</strong> in the US) rather than using chatbot troubleshooting.
                </p>
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-3">
                <h3 className="text-base font-semibold text-white">Nearby Hospitals</h3>
                <p className="text-xs text-slate-400">Find emergency rooms and hospitals near {weather?.location || locationInput}.</p>
                <a
                  href={`https://www.google.com/maps/search/hospitals+near+${mapQueryLocation}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-sm font-medium"
                >
                  Open Hospitals in Maps <ExternalLink className="w-4 h-4" />
                </a>
              </div>

              <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-3">
                <h3 className="text-base font-semibold text-white">Nearby Pharmacies</h3>
                <p className="text-xs text-slate-400">Locate 24/7 pharmacies and medical stores near {weather?.location || locationInput}.</p>
                <a
                  href={`https://www.google.com/maps/search/pharmacy+near+${mapQueryLocation}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-medium"
                >
                  Open Pharmacies in Maps <ExternalLink className="w-4 h-4" />
                </a>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
