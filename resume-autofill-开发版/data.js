const EMPTY_RESUME = {
  basic: {
    gender: "",
    name: "",
    nameEn: "",
    phone: "",
    phoneUS: "",
    email: "",
    wechat: "",
    birth: "",
    currentCity: "",
    currentCityEn: "",
    availableDate: "",
    idCard: "",
    postcode: "",
    personalSite: "",
    address: "",
    addressEn: "",
    preferCities: [],
    extraFields: []
  },
  education: [],
  internship: [],
  projects: [],
  awards: [],
  campusActivities: [],
  jobTarget: {
    position: "",
    positionEn: "",
    type: "",
    typeEn: "",
    duration: "",
    salary: "",
    selfIntro: "",
    selfIntroEn: "",
    cities: [],
    industry: []
  },
  skills: {
    languages: [],
    tools: [],
    english: "",
    chinese: "",
    englishScore: {
      toefl: "",
      gre: "",
      ielts: ""
    }
  },
  custom: []
};

const DEFAULT_CONFIG = {
  moduleOrder: ["basic", "education", "internship", "job", "skills", "awards", "projects", "campus", "custom"],
  hiddenModules: [],
  hiddenFields: [],
  customCities: [],
  customIndustries: []
};

async function loadResumeData() {
  try {
    const res = await fetch(chrome.runtime.getURL("resume-data.json"));
    return await res.json();
  } catch {
    console.warn("resume-data.json 读取失败，使用空模板数据");
    return JSON.parse(JSON.stringify(EMPTY_RESUME));
  }
}

async function loadConfig() {
  try {
    const res = await fetch(chrome.runtime.getURL("resume-config.json"));
    return await res.json();
  } catch {
    return JSON.parse(JSON.stringify(DEFAULT_CONFIG));
  }
}
