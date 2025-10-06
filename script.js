document.addEventListener('DOMContentLoaded', () => {
    // 1. Organização: Agrupando seletores do DOM
    const domElements = {
        questionText: document.getElementById('question-text'),
        alternativeButtons: document.querySelectorAll('.alternative-btn'),
        skipButton: document.getElementById('skip-button'),
        scoreDisplay: document.getElementById('score-display'),
        skipCountDisplay: document.getElementById('skip-count-display'),
        levelDisplay: document.getElementById('level-display'),
        timerDisplay: document.getElementById('timer-display'),
        gameOverModal: document.getElementById('game-over-modal'),
        gameOverModalContent: document.querySelector('#game-over-modal .modal-content'),
        sounds: {
            correct: document.getElementById('correct-sound'),
            incorrect: document.getElementById('incorrect-sound'),
            silvio: document.getElementById('silvio-sound'),
        }
    };

    // Constantes do Jogo
    const GAME_CONFIG = {
        MAX_SKIPS: 5,
        MAX_INCORRECT: 5,
        TIME_PER_QUESTION: 60,
        QUESTIONS_PER_LEVEL: 5,
    };

    // Definição das perguntas
    // Para o jogo completo, você precisaria de 25 perguntas para 5 níveis.
    // Os valores foram ajustados para uma demonstração, não somando 1 milhão ainda.
    let questions = [
        // Nível 1 (Perguntas mais fáceis)
        {
            question: "Qual a capital do Brasil?",
            alternatives: ["Rio de Janeiro", "Brasília", "São Paulo"],
            correct: "Brasília",
            value: 5000
        },
        {
            question: "Quantos lados tem um triângulo?",
            alternatives: ["2", "3", "4"],
            correct: "3",
            value: 10000
        },
        {
            question: "Qual animal é conhecido como o 'rei da selva'?",
            alternatives: ["Tigre", "Leão", "Elefante"],
            correct: "Leão",
            value: 15000
        },
        {
            question: "Qual a cor do céu em um dia ensolarado?",
            alternatives: ["Verde", "Azul", "Amarelo"],
            correct: "Azul",
            value: 20000
        },
        {
            question: "Qual o maior oceano do mundo?",
            alternatives: ["Atlântico", "Índico", "Pacífico"],
            correct: "Pacífico",
            value: 25000
        },
        // Nível 2 (Exemplo de perguntas mais difíceis)
        {
            question: "Quem pintou a Mona Lisa?",
            alternatives: ["Vincent van Gogh", "Leonardo da Vinci", "Pablo Picasso"],
            correct: "Leonardo da Vinci",
            value: 30000
        },
        {
            question: "Qual o elemento químico com o símbolo 'Fe'?",
            alternatives: ["Flúor", "Ferro", "Fósforo"],
            correct: "Ferro",
            value: 35000
        },
        // Adicione mais perguntas para completar os 5 níveis com 5 perguntas cada.
        // Lembre-se de ajustar os valores para que o total chegue a 1 milhão de dólares.
    ];

    // Cores de fundo para cada nível (5 perguntas por nível)
    const levelGradientColors = [
        { color1: '#4facfe', color2: '#00f2fe' }, // Nível 1: Azul vibrante
        { color1: '#43e97b', color2: '#38f9d7' }, // Nível 2: Verde vibrante
        { color1: '#fa709a', color2: '#fee140' }, // Nível 3: Rosa/Amarelo
        { color1: '#f093fb', color2: '#f5576c' }, // Nível 4: Roxo/Vermelho
        { color1: '#ff9a44', color2: '#fc6076' }  // Nível 5: Laranja/Rosa
    ];

    // 2. Organização: Agrupando o estado do jogo
    let gameState;

    function updateDisplay() {
        domElements.scoreDisplay.textContent = `R$ ${gameState.score.toLocaleString('pt-BR')}`;
        domElements.skipCountDisplay.textContent = gameState.skipsRemaining;
        domElements.timerDisplay.textContent = gameState.timeLeft;
        const currentLevel = Math.floor(gameState.currentQuestionIndex / GAME_CONFIG.QUESTIONS_PER_LEVEL) + 1;
        domElements.levelDisplay.textContent = Math.min(5, currentLevel); // Exibe o nível atual (1 a 5)
    }

    function loadQuestion() {
        clearInterval(gameState.timer); // Limpa o timer anterior
        gameState.timeLeft = GAME_CONFIG.TIME_PER_QUESTION; // Reseta o tempo
        updateDisplay();
        startTimer();

        if (gameState.currentQuestionIndex >= questions.length) {
            endGame(true); // Jogo terminado com sucesso
            return;
        }

        // Toca o som do Silvio Santos aleatoriamente (20% de chance por pergunta)
        if (Math.random() < 0.2) {
            domElements.sounds.silvio.play();
        }

        const currentQuestion = questions[gameState.currentQuestionIndex];
        domElements.questionText.textContent = currentQuestion.question;

        // Embaralha as alternativas para que a ordem não seja sempre a mesma
        const shuffledAlternatives = [...currentQuestion.alternatives].sort(() => Math.random() - 0.5);

        domElements.alternativeButtons.forEach((button, index) => {
            button.textContent = shuffledAlternatives[index];
            button.dataset.answer = shuffledAlternatives[index]; // Armazena a alternativa no dataset
            button.classList.remove('correct', 'incorrect'); // Limpa classes de feedback
            button.disabled = false; // Reabilita botões
        });

        domElements.skipButton.disabled = gameState.skipsRemaining === 0;

        // Muda a cor de fundo do body com base no nível
        const currentLevelIndex = Math.floor(gameState.currentQuestionIndex / GAME_CONFIG.QUESTIONS_PER_LEVEL);
        const colors = levelGradientColors[currentLevelIndex % levelGradientColors.length];
        document.body.style.setProperty('--color1', colors.color1);
        document.body.style.setProperty('--color2', colors.color2);
    }

    function startTimer() {
        gameState.timer = setInterval(() => {
            gameState.timeLeft--;
            updateDisplay();
            if (gameState.timeLeft <= 0) {
                clearInterval(gameState.timer);
                gameState.incorrectAttempts++;
                domElements.sounds.incorrect.play();
                if (gameState.incorrectAttempts >= GAME_CONFIG.MAX_INCORRECT) {
                    endGame(false, "O tempo acabou e você atingiu o limite de erros!");
                } else {
                    // Apenas avança para a próxima pergunta se o tempo acabar
                    nextQuestion();
                }
            }
        }, 1000);
    }

    function checkAnswer(selectedButton) {
        const timeSpentOnQuestion = GAME_CONFIG.TIME_PER_QUESTION - gameState.timeLeft;
        gameState.totalTimeSpent += timeSpentOnQuestion;

        clearInterval(gameState.timer); // Para o cronômetro ao responder

        const currentQuestion = questions[gameState.currentQuestionIndex];
        const selectedAnswer = selectedButton.dataset.answer;

        domElements.alternativeButtons.forEach(button => {
            button.disabled = true; // Desabilita todos os botões após uma escolha
            if (button.dataset.answer === currentQuestion.correct) {
                button.classList.add('correct');
            } else if (button === selectedButton) {
                button.classList.add('incorrect');
            }
        });

        if (selectedAnswer === currentQuestion.correct) {
            gameState.score += currentQuestion.value;
            gameState.correctAnswersCount++;
            domElements.sounds.correct.play();
            showCorrectAnswerModal();
        } else {
            gameState.incorrectAttempts++;
            domElements.sounds.incorrect.play();
            if (gameState.incorrectAttempts >= GAME_CONFIG.MAX_INCORRECT) {
                endGame(false, "O tempo acabou!"); // Finaliza o jogo se o tempo esgotar
            } else {
                // 3. Lógica Ajustada: Apenas avança para a próxima pergunta após o erro
                setTimeout(nextQuestion, 2000); // Espera 2s para o jogador ver o erro
            }
        }
        updateDisplay();
    }

    function showCorrectAnswerModal() {
        domElements.gameOverModal.style.display = 'flex';
        domElements.gameOverModalContent.innerHTML = `
            <h2>Muito bem!</h2>
            <p>Vamos para a próxima pergunta.</p>
            <button id="modal-next-question">Avançar</button>
        `;
        document.getElementById('modal-next-question').addEventListener('click', () => {
            domElements.gameOverModal.style.display = 'none';
            nextQuestion();
        });
    }

    function nextQuestion() {
        gameState.currentQuestionIndex++;
        loadQuestion();
    }

    function skipQuestion() {
        if (gameState.skipsRemaining > 0) {
            const timeSpentOnQuestion = GAME_CONFIG.TIME_PER_QUESTION - gameState.timeLeft;
            gameState.totalTimeSpent += timeSpentOnQuestion;
            clearInterval(gameState.timer);

            gameState.skipsRemaining--;
            const penalty = Math.round(gameState.score * 0.1);
            gameState.totalValueLost += penalty;
            gameState.score = Math.max(0, gameState.score - penalty);
            nextQuestion(); // Pula para a próxima
        }
        updateDisplay();
    }

    function endGame(isWinner, reason = "Você errou a pergunta.") {
        clearInterval(gameState.timer);
        domElements.gameOverModal.style.display = 'flex';

        // Calcula estatísticas finais
        const totalQuestionsAttempted = gameState.correctAnswersCount + gameState.incorrectAttempts;
        const accuracy = totalQuestionsAttempted > 0 ? Math.round((gameState.correctAnswersCount / totalQuestionsAttempted) * 100) : 0;
        const skipsUsed = GAME_CONFIG.MAX_SKIPS - gameState.skipsRemaining;
        const minutes = Math.floor(gameState.totalTimeSpent / 60);
        const seconds = gameState.totalTimeSpent % 60;

        const statsHTML = `
            <div class="final-stats">
                <p><strong>Valor Perdido (pulos):</strong> R$ ${gameState.totalValueLost.toLocaleString('pt-BR')}</p>
                <p><strong>Acertos:</strong> ${accuracy}% (${gameState.correctAnswersCount}/${totalQuestionsAttempted})</p>
                <p><strong>Pulos Usados:</strong> ${skipsUsed}</p>
                <p><strong>Tempo Total:</strong> ${minutes}m ${seconds}s</p>
            </div>
        `;

        const silvioImageHTML = `<img src="imagens/silvio.png" alt="Silvio Santos" class="silvio-image">`;

        if (isWinner) {
            domElements.gameOverModalContent.innerHTML = `
                <h2>Parabéns! Você ganhou!</h2>
                <p>Você acertou todas as perguntas e acumulou: <strong>R$ ${gameState.score.toLocaleString('pt-BR')}</strong></p>
                ${statsHTML}
                ${silvioImageHTML}
                <button id="restart-button">Jogar Novamente</button>
            `;
        } else {
            domElements.gameOverModalContent.innerHTML = `
                <h2>Fim de Jogo!</h2>
                <p>${reason}</p>
                <p>Sua pontuação final foi: <strong>R$ ${gameState.score.toLocaleString('pt-BR')}</strong></p>
                ${statsHTML}
                ${silvioImageHTML}
                <button id="restart-button">Tentar Novamente</button>
            `;
        }
        document.getElementById('restart-button').addEventListener('click', () => {
            domElements.gameOverModal.style.display = 'none';
            initGame();
        });
    }

    function initGame() {
        // Reseta o estado do jogo
        gameState = {
            currentQuestionIndex: 0,
            score: 0,
            skipsRemaining: GAME_CONFIG.MAX_SKIPS,
            incorrectAttempts: 0,
            correctAnswersCount: 0,
            totalTimeSpent: 0,
            totalValueLost: 0,
            timer: null,
            timeLeft: GAME_CONFIG.TIME_PER_QUESTION,
        };

        // Embaralha as perguntas no início de cada jogo
        questions.sort(() => Math.random() - 0.5);
        loadQuestion();
    }

    // Event Listeners
    domElements.alternativeButtons.forEach(button => {
        button.addEventListener('click', () => checkAnswer(button));
    });

    // O botão "next" principal foi removido do fluxo, mas o de pular continua
    domElements.skipButton.addEventListener('click', skipQuestion);

    // Inicia o jogo
    initGame();
});