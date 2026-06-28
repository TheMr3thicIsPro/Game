export const TICK_INTERVAL    = 15000;
export const DIVIDEND_INTERVAL = 30000;
export const NEWS_INTERVAL     = 90000;
export const SAVE_INTERVAL     = 5000;
export const MAX_PRICE_HISTORY = 50;
export const OFFLINE_CAP_MS    = 8 * 60 * 60 * 1000; // 8 hours offline max

export const RANKS = [
  { rank:1,  name:'Rookie',    tier:'bronze',  minNet:0,          nextNet:2500,       color:'#CD7F32' },
  { rank:2,  name:'Trader',    tier:'bronze',  minNet:2500,       nextNet:10000,      color:'#CD7F32' },
  { rank:3,  name:'Investor',  tier:'silver',  minNet:10000,      nextNet:50000,      color:'#C0C0C0' },
  { rank:4,  name:'Analyst',   tier:'silver',  minNet:50000,      nextNet:150000,     color:'#C0C0C0' },
  { rank:5,  name:'Broker',    tier:'silver',  minNet:150000,     nextNet:500000,     color:'#C0C0C0' },
  { rank:6,  name:'Banker',    tier:'gold',    minNet:500000,     nextNet:1500000,    color:'#FFD700' },
  { rank:7,  name:'Manager',   tier:'gold',    minNet:1500000,    nextNet:5000000,    color:'#FFD700' },
  { rank:8,  name:'Director',  tier:'gold',    minNet:5000000,    nextNet:15000000,   color:'#FFD700' },
  { rank:9,  name:'Executive', tier:'diamond', minNet:15000000,   nextNet:50000000,   color:'#B9F2FF' },
  { rank:10, name:'VP',        tier:'diamond', minNet:50000000,   nextNet:100000000,  color:'#B9F2FF' },
  { rank:11, name:'Partner',   tier:'diamond', minNet:100000000,  nextNet:500000000,  color:'#B9F2FF' },
  { rank:12, name:'Titan',     tier:'titan',   minNet:500000000,  nextNet:1000000000, color:'#D4A017' },
  { rank:13, name:'Legend',    tier:'titan',   minNet:1000000000, nextNet:Infinity,   color:'#D4A017' },
];

export const ASSET_UNLOCK_RANKS = {
  stocks:      1,
  crypto:      3,
  real_estate: 6,
  startups:    9,
  commodities: 12,
};

export const ASSETS = {
  // STOCKS - unlocked from start
  APEX: {
    id:'APEX', name:'Apex Technology', ticker:'APEX', class:'stocks',
    basePrice:45, volatility:0.06, drift:0.003, dividendRate:0.0008,
    description:'High-growth tech disruptor', sector:'technology', minPrice:5,
  },
  BSC: {
    id:'BSC', name:'BlueStar Corp', ticker:'BSC', class:'stocks',
    basePrice:120, volatility:0.025, drift:0.002, dividendRate:0.0015,
    description:'Stable blue-chip financial titan', sector:'finance', minPrice:20,
  },
  GWE: {
    id:'GWE', name:'GreenWave Energy', ticker:'GWE', class:'stocks',
    basePrice:28, volatility:0.045, drift:0.003, dividendRate:0.001,
    description:'Renewable energy for the future', sector:'energy', minPrice:3,
  },
  NMH: {
    id:'NMH', name:'NovaMed Health', ticker:'NMH', class:'stocks',
    basePrice:85, volatility:0.03, drift:0.002, dividendRate:0.0012,
    description:'Healthcare innovation leader', sector:'healthcare', minPrice:10,
  },
  RTI: {
    id:'RTI', name:'RocketTrade Inc', ticker:'RTI', class:'stocks',
    basePrice:62, volatility:0.07, drift:0.004, dividendRate:0.0006,
    description:'Fintech unicorn going parabolic', sector:'fintech', minPrice:5,
  },
  IBI: {
    id:'IBI', name:'IronBridge Industrial', ticker:'IBI', class:'stocks',
    basePrice:95, volatility:0.035, drift:0.001, dividendRate:0.0018,
    description:'Old-money industrial powerhouse', sector:'industrial', minPrice:15,
  },

  // CRYPTO - unlocked at rank 3
  BTC: {
    id:'BTC', name:'BitCoin', ticker:'BTC', class:'crypto',
    basePrice:28000, volatility:0.10, drift:0.005, dividendRate:0,
    description:'Digital gold. Volatile. Legendary.', sector:'crypto', minPrice:1000,
  },
  ETH: {
    id:'ETH', name:'EtherNet', ticker:'ETH', class:'crypto',
    basePrice:1800, volatility:0.12, drift:0.004, dividendRate:0,
    description:'Smart contract dominance', sector:'crypto', minPrice:100,
  },
  LUNA: {
    id:'LUNA', name:'LunaCoin', ticker:'LUNA', class:'crypto',
    basePrice:12, volatility:0.20, drift:0.006, dividendRate:0,
    description:'High-risk might-moon altcoin', sector:'crypto', minPrice:0.01,
  },
  QBT: {
    id:'QBT', name:'QuantumBit', ticker:'QBT', class:'crypto',
    basePrice:0.08, volatility:0.30, drift:0.01, dividendRate:0,
    description:'Penny crypto. DYOR.', sector:'crypto', minPrice:0.0001,
  },

  // REAL ESTATE - unlocked at rank 6
  CONDO: {
    id:'CONDO', name:'Downtown Condo', ticker:'CONDO', class:'real_estate',
    basePrice:85000, volatility:0.015, drift:0.002, dividendRate:0.003,
    description:'Premium city living. Steady rent.', sector:'residential', minPrice:50000,
  },
  PLAZA: {
    id:'PLAZA', name:'Commerce Plaza', ticker:'PLAZA', class:'real_estate',
    basePrice:250000, volatility:0.012, drift:0.001, dividendRate:0.005,
    description:'Commercial anchor. Passive cash flow.', sector:'commercial', minPrice:150000,
  },
  BEACH: {
    id:'BEACH', name:'Beach House', ticker:'BEACH', class:'real_estate',
    basePrice:450000, volatility:0.02, drift:0.002, dividendRate:0.004,
    description:'Luxury vacation rental empire.', sector:'luxury', minPrice:300000,
  },

  // STARTUPS - unlocked at rank 9
  NEURAL: {
    id:'NEURAL', name:'NeuralAI Labs', ticker:'NEURAL', class:'startups',
    basePrice:50000, volatility:0.15, drift:0.008, dividendRate:0,
    description:'AGI startup. Moon or bust.', sector:'ai', minPrice:1000,
  },
  GTECH: {
    id:'GTECH', name:'GreenTech Solutions', ticker:'GTECH', class:'startups',
    basePrice:25000, volatility:0.12, drift:0.006, dividendRate:0,
    description:'Climate tech. The future is green.', sector:'cleantech', minPrice:500,
  },
  QHEALTH: {
    id:'QHEALTH', name:'QuantumHealth', ticker:'QHEALTH', class:'startups',
    basePrice:75000, volatility:0.13, drift:0.007, dividendRate:0,
    description:'Biotech moonshot. Series C.', sector:'biotech', minPrice:5000,
  },

  // COMMODITIES - unlocked at rank 12
  GOLD: {
    id:'GOLD', name:'Gold', ticker:'GOLD', class:'commodities',
    basePrice:1950, volatility:0.03, drift:0.001, dividendRate:0.001,
    description:'The eternal store of value.', sector:'metals', minPrice:500,
  },
  OIL: {
    id:'OIL', name:'Crude Oil', ticker:'OIL', class:'commodities',
    basePrice:82, volatility:0.06, drift:0.002, dividendRate:0.0015,
    description:'Black gold. Geopolitics rule here.', sector:'energy', minPrice:10,
  },
  WHEAT: {
    id:'WHEAT', name:'Wheat Futures', ticker:'WHEAT', class:'commodities',
    basePrice:6.5, volatility:0.05, drift:0.001, dividendRate:0.002,
    description:'Agricultural stability. Slow but steady.', sector:'agriculture', minPrice:1,
  },
};

export const ASSET_CLASS_META = {
  stocks:      { label:'Stocks',      icon:'📈', color:'#00D16C' },
  crypto:      { label:'Crypto',      icon:'₿',  color:'#F7931A' },
  real_estate: { label:'Real Estate', icon:'🏢', color:'#4FC3F7' },
  startups:    { label:'Startups',    icon:'🚀', color:'#CE93D8' },
  commodities: { label:'Commodities', icon:'🥇', color:'#D4A017' },
};

export const NEWS_EVENTS = [
  { id:'fed_hike',     headline:'Fed raises interest rates 50bps',          detail:'Risk assets sell off as bond yields spike.', impact:{ stocks:-0.05, real_estate:-0.03 },             duration:3, severity:'negative' },
  { id:'fed_cut',      headline:'Fed cuts rates — markets cheer',            detail:'Cheap money floods back into equities.', impact:{ stocks:0.06, real_estate:0.04 },              duration:3, severity:'positive' },
  { id:'inflation',    headline:'Inflation hits 40-year high',               detail:'Hard assets and crypto surge as safe havens.', impact:{ stocks:-0.04, commodities:0.08, crypto:0.05 }, duration:4, severity:'mixed' },
  { id:'gdp_up',       headline:'GDP growth smashes forecasts',              detail:'Bull market sentiment returns.', impact:{ stocks:0.04, commodities:0.02 },            duration:2, severity:'positive' },
  { id:'recession',    headline:'Recession fears grip global markets',       detail:'Everything bleeds red. Hold cash or commodities.', impact:{ stocks:-0.08, real_estate:-0.05, commodities:0.04 }, duration:5, severity:'negative' },
  { id:'bull_run',     headline:'Market enters official bull run territory', detail:'Retail investors flood back in.', impact:{ stocks:0.08, crypto:0.12 },               duration:4, severity:'positive' },
  { id:'tech_earnings',headline:'Tech giants post record-breaking profits',  detail:'Analysts revise targets upward.', impact:{ APEX:0.15, RTI:0.10 },                    duration:2, severity:'positive' },
  { id:'tech_bust',    headline:'Tech sector rout — AI bubble fears',        detail:'Valuations collapse overnight.', impact:{ APEX:-0.12, RTI:-0.15, NEURAL:-0.20 },     duration:3, severity:'negative' },
  { id:'ai_boom',      headline:'Global AI investment hits $1 trillion',     detail:'Every AI play surges.', impact:{ APEX:0.18, NEURAL:0.30, GTECH:0.10 },              duration:3, severity:'positive' },
  { id:'btc_etf',      headline:'Bitcoin ETF finally gets SEC approval',     detail:'Institutional money piles in.', impact:{ BTC:0.25, ETH:0.15 },                      duration:3, severity:'positive' },
  { id:'crypto_crash', headline:'Crypto market in total freefall',           detail:'Liquidations cascade. Panic selling everywhere.', impact:{ crypto:-0.20 },                    duration:4, severity:'negative' },
  { id:'crypto_ban',   headline:'Major nation bans crypto trading',          detail:'Capital flees digital assets.', impact:{ crypto:-0.15 },                            duration:3, severity:'negative' },
  { id:'luna_moon',    headline:'LunaCoin up 400% — FOMO is real',          detail:'Altcoin season ignites.', impact:{ LUNA:0.50, QBT:0.30 },                          duration:2, severity:'positive' },
  { id:'btc_halving',  headline:'Bitcoin halving event triggers supply shock',detail:'Historically bullish signal.', impact:{ BTC:0.20, crypto:0.10 },                   duration:4, severity:'positive' },
  { id:'housing_boom', headline:'Housing prices surge 15% year-over-year',  detail:'Low inventory drives premium valuations.', impact:{ real_estate:0.10 },                     duration:3, severity:'positive' },
  { id:'housing_crash',headline:'Housing market cools sharply',              detail:'Rate-sensitive buyers disappear.', impact:{ real_estate:-0.08 },                     duration:3, severity:'negative' },
  { id:'airbnb_law',   headline:'Cities crack down on short-term rentals',   detail:'Vacation property yields compress.', impact:{ BEACH:-0.12, CONDO:-0.06 },            duration:2, severity:'negative' },
  { id:'oil_shock',    headline:'OPEC cuts production — oil prices spike',   detail:'Supply crunch hits energy markets.', impact:{ OIL:0.20, GWE:0.08 },                 duration:3, severity:'mixed' },
  { id:'green_deal',   headline:'Historic Global Green Deal signed',         detail:'Clean energy wins, fossil fuels lose.', impact:{ GWE:0.25, OIL:-0.10, GTECH:0.15 },  duration:4, severity:'mixed' },
  { id:'bank_crisis',  headline:'Regional bank crisis spreads to markets',   detail:'Financial sector contagion fears.', impact:{ BSC:-0.15, stocks:-0.05 },               duration:4, severity:'negative' },
  { id:'fintech_surge',headline:'Fintech disrupts traditional banking',      detail:'Incumbents lose market share fast.', impact:{ RTI:0.20, BSC:-0.08 },                 duration:2, severity:'mixed' },
  { id:'fda_approval', headline:'FDA approves blockbuster new drug',         detail:'Biotech sector celebratory rally.', impact:{ NMH:0.20, QHEALTH:0.25 },               duration:2, severity:'positive' },
  { id:'gold_rush',    headline:'Geopolitical tensions boost gold demand',   detail:'Safe-haven buying intensifies.', impact:{ GOLD:0.12, stocks:-0.03 },                 duration:3, severity:'mixed' },
  { id:'drought',      headline:'Severe drought hits global grain supply',   detail:'Agricultural commodity squeeze.', impact:{ WHEAT:0.18 },                             duration:3, severity:'positive' },
  { id:'commodity_super',headline:'Commodity supercycle officially declared',detail:'Real assets outperform equities.', impact:{ commodities:0.10 },                      duration:4, severity:'positive' },
  { id:'startup_ipo',  headline:'Billion-dollar startup files for IPO',      detail:'Startup sector gets re-rated.', impact:{ NEURAL:0.25, GTECH:0.20, QHEALTH:0.20 },   duration:2, severity:'positive' },
  { id:'industrial',   headline:'Infrastructure spending bill passes',        detail:'Industrial orders surge.', impact:{ IBI:0.15, GWE:0.08 },                           duration:3, severity:'positive' },
  { id:'health_scare', headline:'New pandemic variant rattles markets',       detail:'Defensive plays outperform.', impact:{ NMH:0.10, stocks:-0.06 },                    duration:3, severity:'mixed' },
];

export const STORY_BEATS = {
  500:        { title:'Day One',           text:"You've got $500 and a dream. The market waits for no one. Let's get it." },
  1000:       { title:'First Grand',       text:"$1,000. Your friends wouldn't believe you if you told them. Don't tell them yet." },
  5000:       { title:'Five K',            text:"Five thousand dollars. You've started checking charts before checking messages." },
  10000:      { title:'Five Figures',      text:"Ten thousand. Something clicked. You can actually read this market now." },
  25000:      { title:'Quarter Century',   text:"Twenty-five K. You skipped happy hour to watch the ticker. Worth it." },
  100000:     { title:'Six Figures!',      text:"SIX FIGURES. People are asking you for stock advice. Be careful what you say." },
  500000:     { title:'Half a Million',    text:"Half a million. You upgraded your setup. The city outside looks different now." },
  1000000:    { title:'MILLIONAIRE',       text:"One. Million. Dollars. You didn't just get lucky — you proved something. The real game starts now." },
  10000000:   { title:'Ten Million',       text:"Ten million. You have a financial advisor now. He calls you sir. You haven't decided how you feel about it." },
  100000000:  { title:'A Hundred Million', text:"One hundred million dollars. You're on the radar. The hedge funds are watching you now." },
  1000000000: { title:'BILLIONAIRE',       text:"One billion dollars. You didn't just beat the market. You became it. What happens next is up to you." },
};

export const MILESTONES = [
  1000, 5000, 10000, 25000, 50000, 100000, 250000, 500000,
  1000000, 5000000, 10000000, 50000000, 100000000, 500000000, 1000000000,
];

export const ACHIEVEMENTS = {
  first_buy:    { name:'First Trade',       desc:'Make your first purchase',              icon:'🎯', secret:false },
  diversify:    { name:'Diversified',       desc:'Hold 4 different assets simultaneously', icon:'📊', secret:false },
  big_win:      { name:'Big Tick',          desc:'Gain $10K in a single market tick',     icon:'💰', secret:false },
  crypto_bro:   { name:'Crypto Bro',        desc:'Unlock and invest in crypto',           icon:'₿',  secret:false },
  hodl:         { name:'HODL',              desc:'Hold an asset through 20+ ticks',       icon:'💎', secret:true  },
  prestige1:    { name:'Reborn',            desc:'Complete your first prestige reset',     icon:'♾️', secret:false },
  landlord:     { name:'Landlord',          desc:'Own 3 real estate properties',          icon:'🏠', secret:false },
  whale:        { name:'Whale',             desc:'Hold $1M in a single asset',            icon:'🐋', secret:true  },
  comeback:     { name:'Comeback Kid',      desc:'Recover from under $100 net worth',     icon:'🔥', secret:true  },
  millionaire:  { name:'Self-Made',         desc:'Reach $1,000,000 net worth',            icon:'💵', secret:false },
  speed_run:    { name:'Speed Demon',       desc:'Reach $10K in under 10 minutes',        icon:'⚡', secret:true  },
};

export const PRESTIGE_UNLOCK_NET = 1000000;
export const PRESTIGE_DIVIDEND_BONUS = 0.25;
export const MAX_PRESTIGE = 10;

export const CHARACTER_TIERS = [
  { minNet:0,        tier:'hoodie'  },
  { minNet:100000,   tier:'business'},
  { minNet:10000000, tier:'suit'    },
];
