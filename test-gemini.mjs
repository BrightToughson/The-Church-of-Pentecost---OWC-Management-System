const GEMINI_API_KEY = 'AIzaSyDpa61cX1FxHkNTyefhknLSMI_GPSitAj8';

async function testGemini() {
  const requestBody = {
    contents: [{
      role: "user",
      parts: [{ text: "Hello" }]
    }],
    systemInstruction: {
      parts: [{ text: "You are a helpful assistant." }]
    }
  };

  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash-latest:generateContent?key=${GEMINI_API_KEY}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(requestBody)
  });

  const aiData = await response.json();
  console.log("Status:", response.status);
  console.log(JSON.stringify(aiData, null, 2));
}

testGemini();
