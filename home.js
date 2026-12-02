(() => {
  'use strict';
  const copy = window.SHOP_CONTENT;
  const [note, signature] = copy.note.split('——');
  document.querySelector('#note-text').textContent = note;
  document.querySelector('#note-sign').textContent = '——' + signature;
  document.querySelector('#headline').textContent = copy.headline.replace(/^今日头条[：:]\s*/, '');
  document.querySelector('#footer-wish').textContent = copy.wish;
  document.title = copy.title;
  document.querySelector('.brand span').textContent = copy.title;
  document.querySelector('.painted-sign span').textContent = copy.title;
  document.querySelector('meta[property="og:title"]').content = copy.title;
  const heading = document.querySelector('h1');
  if (heading.textContent.trim() !== copy.title) heading.textContent = copy.title;

  // Small hand-inked stationery symbols. The scenes themselves are bundled paintings.
  document.querySelectorAll('canvas[data-art]').forEach(canvas => {
    canvas.width = canvas.height = 150;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.scale(150 / 48, 150 / 48);
    ctx.lineJoin = ctx.lineCap = 'round';
    const ink = '#694835', red = '#cb5148', white = '#fff6dc', green = '#82aa88';
    function draw(path, fill, stroke = ink, width = 1.8) {
      const shape = new Path2D(path);
      if (fill) { ctx.fillStyle = fill; ctx.fill(shape); }
      if (stroke) { ctx.lineWidth = width; ctx.strokeStyle = stroke; ctx.stroke(shape); }
    }
    function dot(x, y, r, color) {
      ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x,y,r,0,Math.PI * 2); ctx.fill();
    }
    switch (canvas.dataset.art) {
      case 'store':
        draw('M7 19H41V41H7Z','#f9dca8');
        draw('M10 22H24V34H10Z','#add7ce');
        draw('M27 23H37V41H27Z','#d7a47b');
        draw('M29 26H35V32H29Z','#b7dfdc',ink,1);
        draw('M4 18L9 7H38L44 18V21Q40 26 36 21Q32 26 28 21Q24 26 20 21Q16 26 12 21Q8 26 4 21Z',white);
        draw('M9 7H14L12 18V21Q8 25 4 21V18Z',red,ink,1.1);
        draw('M20 7H26L28 18V21Q24 25 20 21V18Z',red,ink,1.1);
        draw('M32 7H38L44 18V21Q40 25 36 21V18Z',red,ink,1.1);
        draw('M4 41H44',null,ink,2.4);dot(34.5,36,1,ink);break;
      case 'berry':
        draw('M9 20C10 11 21 9 27 12C40 9 43 21 37 31Q30 43 18 44Q8 38 9 20Z','#df6154');
        draw('M19 15Q12 12 13 7Q20 6 24 11Q23 4 27 2Q30 7 28 12Q36 6 39 10Q35 16 29 17L28 23L23 17L16 21Z',green);
        [[15,23],[24,25],[33,22],[18,31],[28,32],[20,39]].forEach(([x,y])=>draw('M'+x+' '+y+'l-1 2',null,'#ffdf92',1.7));break;
      case 'receipt':
        draw('M12 6L15 8L18 6L22 8L26 6L30 8L35 6L36 40L32 38L28 41L24 38L20 40L16 38L12 41Z',white,'#704941',2.2);
        draw('M18 15H30 M18 21H28 M18 27H24 M25 32H31',null,'#af6956',2);break;
      case 'cup':
        draw('M34 18Q43 15 42 22Q42 28 34 28',null,ink,2.7);
        draw('M7 17Q18 20 35 17L33 30Q27 38 17 34Q10 32 9 26Z',white);
        draw('M8 17Q19 12 35 17Q23 21 8 17Z','#b47d54');
        draw('M5 35Q24 41 41 33',null,'#698d78',2.7);draw('M18 12Q14 9 18 5 M25 12Q22 8 26 5',null,'#7d9279',1.6);break;
      case 'folder':
        draw('M4 13Q4 10 8 10H17L22 15H39Q43 15 43 20L40 36Q40 39 35 39H8Q5 39 5 36Z','#edc38e',ink,2.4);
        draw('M7 21H41L38 38H7Z','#ffdfae',ink,2.1);
        draw('M22 27Q20 22 17 25Q15 28 21 32Q30 28 27 25Q24 23 22 27Z',red,null);break;
      case 'announce':
        draw('M9 19L18 19L35 10V34L18 27H9Z',null,'#fcdb9b',2.2);
        draw('M12 27L16 37H21L18 27 M40 16L44 13 M40 24H45',null,'#fcdb9b',2);break;
      case 'clover':
        draw('M24 24Q25 35 17 43',null,'#5f8054',2.7);
        for(let i=0;i<4;i++){ctx.save();ctx.translate(24,21);ctx.rotate(i*Math.PI/2+.25);draw('M0 0Q-13 -4 -9 -12Q-6 -16 -1 -11Q3 -18 8 -13Q12 -7 0 0Z',['#91b47c','#a2be88','#80a876','#a1bc86'][i],'#62815d',1.45);ctx.restore()}break;
      case 'bow':
        draw('M21 21Q9 11 5 13Q0 22 6 34Q12 35 22 28 M27 20Q39 12 43 15Q48 24 42 34Q35 34 26 28Z','#de8070',ink,1.8);
        draw('M19 21Q23 17 28 21L28 27Q23 31 19 27Z',red);break;
    }
  });
})();
