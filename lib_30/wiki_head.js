function onLoadWikiGame() {
  spinner.stop();
  var elem = document.getElementById("spinner_div");
  if (elem) {
    elem.parentNode.removeChild(elem);
  }
}

function menuButtonClick() {
  let element = document.getElementById("wiki_id_menu_bar");
  if (element.style.display === 'none' || element.style.display === '') {
    element.style.display = 'block';
  } else {
    element.style.display = 'none';
  }
}
