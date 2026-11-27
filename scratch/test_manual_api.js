const fs = require('fs');

async function runTest() {
  console.log('[Test 1] Testing Manual Time Mode (/api/process-video)...');
  const formData = new FormData();
  formData.append('videoUrl', 'https://www.youtube.com/watch?v=UF8uR6Z6KLc');
  formData.append('clipCount', '3');
  formData.append('manualStartTime', '00:30');
  formData.append('manualEndTime', '01:15');
  formData.append('fitMode', 'smart_fit');

  const res = await fetch('http://localhost:3000/api/process-video', {
    method: 'POST',
    body: formData
  });

  const data = await res.json();
  console.log('Success:', data.success);
  console.log('Clips count:', data.clips ? data.clips.length : 0);
  if (data.clips && data.clips.length > 0) {
    const manualClip = data.clips[0];
    console.log('First Clip Title:', manualClip.title);
    console.log('Time Range:', manualClip.startTime, '->', manualClip.endTime);
    console.log('Seconds:', manualClip.startSeconds, '->', manualClip.endSeconds, 'Duration:', manualClip.durationSeconds);
    console.log('Total Captions Count:', manualClip.captions ? manualClip.captions.length : 0);
    if (manualClip.captions && manualClip.captions.length > 0) {
      console.log('First Caption Word:', manualClip.captions[0]);
      console.log('Last Caption Word:', manualClip.captions[manualClip.captions.length - 1]);
    }
  }

  console.log('\n[Test 2] Testing Auto AI Mode (No Manual Time)...');
  const autoFormData = new FormData();
  autoFormData.append('videoUrl', 'https://www.youtube.com/watch?v=UF8uR6Z6KLc');
  autoFormData.append('clipCount', '2');
  autoFormData.append('fitMode', 'smart_fit');

  const autoRes = await fetch('http://localhost:3000/api/process-video', {
    method: 'POST',
    body: autoFormData
  });

  const autoData = await autoRes.json();
  console.log('Auto Clips count:', autoData.clips ? autoData.clips.length : 0);
  if (autoData.clips && autoData.clips.length > 0) {
    autoData.clips.forEach((c, idx) => {
      console.log('Clip ' + (idx + 1) + ': ' + c.title + ' (' + c.startTime + ' - ' + c.endTime + ', ' + c.durationSeconds + 's) Captions: ' + (c.captions ? c.captions.length : 0));
    });
  }
}

runTest().catch(console.error);
