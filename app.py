from flask import Flask, request, jsonify, render_template
import pickle
import numpy as np

app = Flask(__name__)



# Load model
model = pickle.load(open("startup_model.pkl", "rb"))

@app.route('/')
def home():
    return render_template('index.html')

@app.route('/predict', methods=['POST'])
def predict():
    data = request.json

    try:
        # Convert input to float list
        input_data = np.array([
            float(data['funding_total_usd']),
            float(data['milestones']),
            float(data['relationships']),
            float(data['funding_rounds'])
        ]).reshape(1, -1)

        prediction = int(model.predict(input_data)[0])
        probability = model.predict_proba(input_data)[0][1]
        
        success_prob_percent = round(probability * 100, 2)
        startup_score = int(probability * 100)
        
        if startup_score >= 75:
            risk_level = "Low"
        elif startup_score >= 45:
            risk_level = "Medium"
        else:
            risk_level = "High"
            
        suggestions = []
        if float(data['funding_total_usd']) < 500000:
            suggestions.append("Consider increasing funding to ensure longer runway.")
        if float(data['milestones']) < 2:
            suggestions.append("Focus on achieving key product or business milestones.")
        if float(data['relationships']) < 3:
            suggestions.append("Build more strategic industry relationships and partnerships.")
        if float(data['funding_rounds']) < 2:
            suggestions.append("Plan for subsequent funding rounds to sustain growth.")
            
        if not suggestions:
            if startup_score >= 75:
                suggestions.append("Strong fundamentals detected. Continue current growth trajectory.")
            else:
                suggestions.append("Review operations to improve overall metrics.")

        return jsonify({
            "prediction": prediction,
            "success_probability": success_prob_percent,
            "startup_score": startup_score,
            "risk_level": risk_level,
            "suggestions": suggestions
        })

    except Exception as e:
        return jsonify({"error": f"Invalid input: {str(e)}"}), 400
    
if __name__ == "__main__":
    app.run(debug=True, port=5001)