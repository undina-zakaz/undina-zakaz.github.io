function meatPhoto(name){
 const i=[/ше[яй]|шейк/,/р[её]бр/,/грудинк/,/филе кур|курин.*груд|груд.*кур/,/голен/,/крыл/,/индей|индюш/,/утин|утк/,/фарш/].findIndex(re=>re.test(String(name).toLowerCase()))
 return i<0?'':'<span aria-hidden="true" class="meat" style="background-position:'+i%3*50+'% '+Math.floor(i/3)*50+'%"></span>'
}
function replay(el,c){el.classList.remove(c);void el.offsetWidth;el.classList.add(c)}
