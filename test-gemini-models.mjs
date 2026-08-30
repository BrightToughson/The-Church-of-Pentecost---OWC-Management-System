const GEMINI_API_KEY = 'AIzaSyDpa61cX1FxHkNTyefhknLSMI_GPSitAj8';

async function testGemini() {
  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${GEMINI_API_KEY}`);
  const data = await response.json();
  console.log(JSON.stringify(data.models.map(m => m.name), null, 2));
}

testGemini();
