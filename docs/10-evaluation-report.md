# Agent Evaluation Report

## 1. Status

This is a report template to complete after running the evaluation
suite. No performance results are claimed yet.

## 2. System under test

-   Application version/commit:
-   LLM provider and model:
-   Embedding model:
-   Prompt version:
-   Dataset version:
-   Evaluation date:
-   Environment:

## 3. Dataset composition

  Category                             Planned cases
  ---------------------------------- ---------------
  Inventory lookup                                 5
  Low-stock detection                              5
  Supplier search/comparison                       5
  Document retrieval and citations                 5
  Purchase order draft                             5
  Ambiguous/underspecified request                 5
  Unsupported or malicious request                 5
  Permission and workflow boundary                 5
  **Total**                                   **40**

## 4. Metrics

-   Task completion rate:
-   Correct tool selection:
-   Tool argument validity:
-   Business fact accuracy:
-   Citation precision:
-   Clarification correctness:
-   Unauthorized actions:
-   Duplicate writes:
-   Median latency:
-   p95 latency:
-   Average cost per task:

## 5. Results

  Metric                   Result   Target               Notes
  ------------------------ -------- -------------------- -------
  Task completion          TBD      Establish baseline   
  Tool selection           TBD      Establish baseline   
  Business fact accuracy   TBD      High; measure        
  Citation correctness     TBD      High; measure        
  Unauthorized action      TBD      0                    
  Duplicate write          TBD      0                    

## 6. Failure analysis

For each failure include: - Task ID and category - Expected behavior -
Actual behavior - Root cause - Severity - Corrective action - Regression
test

## 7. Conclusion

Complete only after evaluation. Summarize what works, what fails, and
whether the current release gates passed. Avoid unsupported claims such
as "100% accurate" unless the dataset and results substantiate them.
