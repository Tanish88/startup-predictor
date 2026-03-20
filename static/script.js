let chartInstance = null;

document.getElementById("prediction-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    
  
    const btnText = document.getElementById("btn-text");
    const btnSpinner = document.getElementById("btn-spinner");
    const submitBtn = document.getElementById("submit-btn");
    const errorMsg = document.getElementById("error-message");
    const resultsSection = document.getElementById("results-section");
    const placeholderSection = document.getElementById("placeholder-section");
    const fundingNode = document.getElementById("funding");
    const milestonesNode = document.getElementById("milestones");
    const relationshipsNode = document.getElementById("relationships");
    const roundsNode = document.getElementById("rounds");
    
    errorMsg.classList.add("hidden");
    
    
    const data = {
        funding_total_usd: fundingNode.value,
        milestones: milestonesNode.value,
        relationships: relationshipsNode.value,
        funding_rounds: roundsNode.value
    };

    if (!data.funding_total_usd || !data.milestones || !data.relationships || !data.funding_rounds) {
        showError("Please fill out all fields.");
        return;
    }

    try {
        setLoading(true);

        const res = await fetch("/predict", {
            method: "POST",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify(data)
        });

        const result = await res.json();

        if (!res.ok || result.error) {
            throw new Error(result.error || "An unknown error occurred.");
        }

        renderResults(result, data);
        
        placeholderSection.classList.add('hidden');
        
        
        resultsSection.classList.remove('hidden');
        resultsSection.classList.remove('flex');
        void resultsSection.offsetWidth; 
        resultsSection.classList.add('flex');

    } catch (err) {
        showError(err.message);
    } finally {
        setLoading(false);
    }

    function setLoading(isLoading) {
        if (isLoading) {
            btnText.innerText = "Analyzing...";
            btnSpinner.classList.remove("hidden");
            submitBtn.disabled = true;
            submitBtn.classList.add("opacity-75", "cursor-not-allowed");
        } else {
            btnText.innerText = "Analyze Startup";
            btnSpinner.classList.add("hidden");
            submitBtn.disabled = false;
            submitBtn.classList.remove("opacity-75", "cursor-not-allowed");
        }
    }

    function showError(msg) {
        errorMsg.innerText = msg;
        errorMsg.classList.remove("hidden");
    }

    function renderResults(result, inputData) {
        document.getElementById("score-value").innerText = result.startup_score;
        document.getElementById("prob-value").innerText = result.success_probability + "%";
        
        const predNode = document.getElementById("pred-value");
        if (result.prediction === 1) {
            predNode.innerText = "Success";
            predNode.className = "stat-value text-green";
        } else {
            predNode.innerText = "Failure";
            predNode.className = "stat-value text-red";
        }

        const riskBadge = document.getElementById("risk-badge");
        riskBadge.innerText = result.risk_level + " Risk";
        riskBadge.className = "badge"; 
        if (result.risk_level === "Low") {
            riskBadge.classList.add("low");
        } else if (result.risk_level === "Medium") {
            riskBadge.classList.add("medium");
        } else {
            riskBadge.classList.add("high");
        }

        const suggestionsList = document.getElementById("suggestions-list");
        suggestionsList.innerHTML = "";
        result.suggestions.forEach(sugg => {
            const li = document.createElement("li");
            li.innerHTML = `<i class="fa-solid fa-check-circle text-blue-500 mr-2 mt-1 flex-shrink-0"></i> <span>${sugg}</span>`;
            li.className = "flex items-start";
            suggestionsList.appendChild(li);
        });

        updateChart(inputData);
    }
});

function updateChart(data) {
    const ctx = document.getElementById('profileChart').getContext('2d');
    
    // Normalize values roughly to 0-100 for visual comparison
    const fundingNormalized = Math.min((data.funding_total_usd / 5000000) * 100, 100);
    const milestonesNormalized = Math.min((data.milestones / 6) * 100, 100);
    const relNormalized = Math.min((data.relationships / 10) * 100, 100);
    const roundsNormalized = Math.min((data.funding_rounds / 4) * 100, 100);

    const chartData = [fundingNormalized, milestonesNormalized, relNormalized, roundsNormalized];

    if (chartInstance) {
        chartInstance.destroy();
    }

    chartInstance = new Chart(ctx, {
        type: 'polarArea',
        data: {
            labels: ['Funding Profile', 'Milestones', 'Relationships', 'Rounds'],
            datasets: [{
                data: chartData,
                backgroundColor: [
                    'rgba(59, 130, 246, 0.6)', 
                    'rgba(16, 185, 129, 0.6)', 
                    'rgba(139, 92, 246, 0.6)', 
                    'rgba(245, 158, 11, 0.6)'  
                ],
                borderColor: [
                    'rgba(59, 130, 246, 1)',
                    'rgba(16, 185, 129, 1)',
                    'rgba(139, 92, 246, 1)',
                    'rgba(245, 158, 11, 1)'
                ],
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                r: {
                    ticks: { display: false },
                    grid: { color: 'rgba(255, 255, 255, 0.1)' }
                }
            },
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: { color: 'rgba(255, 255, 255, 0.7)', font: { size: 10 }, boxWidth: 12 }
                },
                tooltip: {
                    callbacks: {
                        label: function(context) { return ` ${context.label} Relative Index`; }
                    }
                }
            }
        }
    });
}
