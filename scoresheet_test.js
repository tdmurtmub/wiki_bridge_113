describe("Score Sheet", () => {
  it("should initialize the score sheet with the provided hands", () => {
    const hands = 'W5H1BT3N1B';
    const scorePadElement = document.getElementById('score_pad');
    const handsPlayedElement = document.getElementById('hands');
    initializeScoreSheet(hands, scorePadElement, handsPlayedElement);
    expect(scorePadElement.rows[3].cells[0].innerText).toContain("#1 (5H) 150");
    expect(scorePadElement.rows[4].cells[1].innerText).toContain("100 (3NT) #2");
  });
});
