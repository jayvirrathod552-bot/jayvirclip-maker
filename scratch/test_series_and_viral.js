const fs = require('fs');

async function testSeriesAndViralRating() {
  console.log('[Test 1] Testing Multi-Part Cliffhanger Series + YouTube Viral Rating...');
  const formData = new FormData();
  formData.append('videoUrl', 'https://www.youtube.com/watch?v=UF8uR6Z6KLc');
  formData.append('clipCount', '3');
  formData.append('durationPreference', 'under_30'); // Test duration preference
  formData.append('fitMode', 'smart_fit');

  const res = await fetch('http://localhost:3000/api/process-video', {
    method: 'POST',
    body: formData
  });

  const data = await res.json();
  console.log('API Status Success:', data.success);
  console.log('Total Clips Generated:', data.clips ? data.clips.length : 0);

  if (data.clips) {
    data.clips.forEach((c, i) => {
      console.log(`\n--- Clip ${i + 1} ---`);
      console.log('Title:', c.title);
      console.log('Part Badge:', c.partBadge);
      console.log('Duration:', c.durationSeconds + 's (' + c.startTime + ' - ' + c.endTime + ')');
      console.log('YouTube Viral Chance:', c.youtubeViralChance + '%');
      console.log('Suspense Teaser (Cliffhanger to next part):', c.cliffhangerTeaser);
      console.log('Algorithm Reason:', c.youtubeViralReason);
      console.log('Captions Count:', c.captions ? c.captions.length : 0);
    });
  }
}

testSeriesAndViralRating().catch(console.error);
