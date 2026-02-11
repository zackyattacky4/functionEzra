import { Page, expect } from '@playwright/test';
import { BasePage } from './base-page';
import { TIMEOUTS, QUESTIONNAIRE_ANSWERS } from '../utils/test-data';
import { logTestStep } from '../utils/helpers';

/**
 * Medical Questionnaire Page Object
 * 
 * Handles the medical questionnaire that users complete after payment,
 * including government ID upload and health questions
 */
export class QuestionnairePage extends BasePage {
  // Selectors
  private readonly selectors = {
    // Questionnaire navigation
    beginQuestionnaireButton: 'button:has-text("Begin medical questionnaire"), button:has-text("Start Questionnaire")',
    nextButton: 'button:has-text("Next"), button:has-text("Continue")',
    submitButton: 'button:has-text("Submit"), button:has-text("Complete")',
    previousButton: 'button:has-text("Previous"), button:has-text("Back")',
    
    // Progress indicators
    progressBar: '.progress-bar, .questionnaire-progress, [data-testid="progress"]',
    questionCounter: '.question-counter, [data-testid="question-counter"]',
    
    // Question types
    yesNoQuestion: '.yes-no-question, .radio-question, [data-testid="yes-no"]',
    multipleChoiceQuestion: '.multiple-choice, .checkbox-question, [data-testid="multiple-choice"]',
    textInputQuestion: '.text-input, .textarea-question, [data-testid="text-input"]',
    
    // Answer options
    yesOption: 'input[value="yes"], label:has-text("Yes"), .yes-option',
    noOption: 'input[value="no"], label:has-text("No"), .no-option',
    radioOption: 'input[type="radio"], .radio-option',
    checkboxOption: 'input[type="checkbox"], .checkbox-option',
    textInput: 'input[type="text"], textarea, .text-input-field',
    
    // Government ID upload
    idUploadSection: '.id-upload, .government-id, [data-testid="id-upload"]',
    fileInput: 'input[type="file"], .file-input',
    uploadButton: 'button:has-text("Upload"), .upload-button',
    uploadedFile: '.uploaded-file, .file-preview, [data-testid="uploaded-file"]',
    cameraCapture: '.camera-capture, [data-testid="camera"]',
    
    // Question content
    questionText: '.question-text, .question-title, [data-testid="question"]',
    questionDescription: '.question-description, .question-help, [data-testid="description"]',
    
    // Completion
    completionMessage: '.completion-message, .success-message, [data-testid="complete"]',
    confirmationNumber: '.confirmation-number, .reference-number, [data-testid="confirmation"]',
    
    // Common elements
    errorMessage: '.error-message, .alert-danger, [data-testid="error"]',
    validationMessage: '.validation-message, .field-error, [data-testid="validation"]',
    loadingIndicator: '.loading, .spinner, [data-testid="loading"]'
  };

  constructor(page: Page) {
    super(page, 'QuestionnairePage');
  }

  /**
   * Get the questionnaire page URL
   */
  protected getPageUrl(): string {
    return '/questionnaire';
  }

  /**
   * Verify questionnaire page has loaded correctly
   */
  protected async verifyPageLoaded(): Promise<void> {
    // Wait for page to load
    await this.page.waitForLoadState('networkidle', TIMEOUTS.long);
    
    // Check if we're on questionnaire page
    const currentUrl = this.getCurrentUrl();
    expect(currentUrl).toContain('/questionnaire') || expect(currentUrl).toContain('medical');
    
    // Wait for either begin button or first question
    const beginButtonVisible = await this.isElementVisible(this.selectors.beginQuestionnaireButton, TIMEOUTS.short);
    const questionVisible = await this.isElementVisible(this.selectors.questionText, TIMEOUTS.short);
    
    expect(beginButtonVisible || questionVisible).toBe(true);
  }

  /**
   * Begin the medical questionnaire
   */
  async beginQuestionnaire(): Promise<void> {
    logTestStep(this.pageName, 'Begin', 'Starting medical questionnaire');
    
    if (await this.isElementVisible(this.selectors.beginQuestionnaireButton, TIMEOUTS.medium)) {
      await this.clickElement(this.selectors.beginQuestionnaireButton, 'Begin Questionnaire');
      await this.wait(2000);
    }
  }

  /**
   * Upload government ID
   */
  async uploadGovernmentID(filePath: string): Promise<void> {
    logTestStep(this.pageName, 'Upload ID', `Uploading government ID: ${filePath}`);
    
    // Wait for ID upload section
    await this.waitForElement(this.selectors.idUploadSection, TIMEOUTS.medium);
    
    // Upload file
    if (await this.isElementVisible(this.selectors.fileInput, TIMEOUTS.short)) {
      await this.uploadFile(this.selectors.fileInput, filePath);
    } else {
      // Click upload button first, then upload file
      await this.clickElement(this.selectors.uploadButton, 'Upload Button');
      await this.wait(1000);
      await this.uploadFile(this.selectors.fileInput, filePath);
    }
    
    // Wait for upload to complete
    await this.waitForElement(this.selectors.uploadedFile, TIMEOUTS.long);
    
    // Take screenshot after upload
    await this.takeScreenshot('id-uploaded');
  }

  /**
   * Answer yes/no question
   */
  async answerYesNoQuestion(answer: 'yes' | 'no'): Promise<void> {
    const questionText = await this.getCurrentQuestionText();
    logTestStep(this.pageName, 'Answer Question', `Answering "${questionText}" with: ${answer}`);
    
    const selector = answer === 'yes' ? this.selectors.yesOption : this.selectors.noOption;
    await this.clickElement(selector, `Answer: ${answer}`);
    
    // Wait a moment for selection to register
    await this.wait(500);
  }

  /**
   * Answer multiple choice question
   */
  async answerMultipleChoiceQuestion(optionText: string): Promise<void> {
    const questionText = await this.getCurrentQuestionText();
    logTestStep(this.pageName, 'Answer Question', `Answering "${questionText}" with: ${optionText}`);
    
    const optionSelector = `${this.selectors.radioOption}:has-text("${optionText}")`;
    await this.clickElement(optionSelector, `Option: ${optionText}`);
    
    await this.wait(500);
  }

  /**
   * Answer text input question
   */
  async answerTextInputQuestion(text: string): Promise<void> {
    const questionText = await this.getCurrentQuestionText();
    logTestStep(this.pageName, 'Answer Question', `Answering "${questionText}" with text: ${text}`);
    
    await this.fillField(this.selectors.textInput, text, 'Text Answer');
  }

  /**
   * Get current question text
   */
  async getCurrentQuestionText(): Promise<string> {
    if (await this.isElementVisible(this.selectors.questionText, TIMEOUTS.short)) {
      return await this.getElementText(this.selectors.questionText);
    }
    return '';
  }

  /**
   * Go to next question
   */
  async nextQuestion(): Promise<void> {
    logTestStep(this.pageName, 'Next', 'Moving to next question');
    
    await this.clickElement(this.selectors.nextButton, 'Next Button');
    await this.wait(2000);
  }

  /**
   * Go to previous question
   */
  async previousQuestion(): Promise<void> {
    if (await this.isElementVisible(this.selectors.previousButton, TIMEOUTS.short)) {
      logTestStep(this.pageName, 'Previous', 'Moving to previous question');
      await this.clickElement(this.selectors.previousButton, 'Previous Button');
      await this.wait(2000);
    }
  }

  /**
   * Submit questionnaire
   */
  async submitQuestionnaire(): Promise<void> {
    logTestStep(this.pageName, 'Submit', 'Submitting questionnaire');
    
    await this.clickElement(this.selectors.submitButton, 'Submit Button');
    
    // Wait for submission to complete
    await this.waitForSubmissionToComplete();
  }

  /**
   * Wait for questionnaire submission to complete
   */
  private async waitForSubmissionToComplete(): Promise<void> {
    // Wait for loading indicator if present
    if (await this.isElementVisible(this.selectors.loadingIndicator, TIMEOUTS.short)) {
      await this.waitForElementToDisappear(this.selectors.loadingIndicator, TIMEOUTS.extraLong);
    }
    
    // Wait for completion message
    await this.waitForElement(this.selectors.completionMessage, TIMEOUTS.extraLong);
    
    // Additional wait for final processing
    await this.wait(3000);
  }

  /**
   * Complete standard medical questionnaire with default answers
   */
  async completeStandardQuestionnaire(idFilePath?: string): Promise<string> {
    logTestStep(this.pageName, 'Complete', 'Completing standard medical questionnaire');
    
    // Begin questionnaire if needed
    await this.beginQuestionnaire();
    
    // Upload government ID if provided
    if (idFilePath) {
      await this.uploadGovernmentID(idFilePath);
    }
    
    // Answer standard medical questions with default "no" answers
    const standardQuestions = [
      'metal', 'pacemaker', 'claustrophobia', 'pregnancy', 
      'kidney', 'surgery', 'allergies', 'medications'
    ];
    
    for (const question of standardQuestions) {
      // Check if we're still on questionnaire
      const currentUrl = this.getCurrentUrl();
      if (!currentUrl.includes('/questionnaire') && !currentUrl.includes('medical')) {
        break;
      }
      
      // Wait for question to load
      await this.wait(1000);
      
      // Answer question based on default answers
      if (await this.isElementVisible(this.selectors.yesNoQuestion, TIMEOUTS.short)) {
        const answer = QUESTIONNAIRE_ANSWERS[question as keyof typeof QUESTIONNAIRE_ANSWERS] || 'no';
        await this.answerYesNoQuestion(answer as 'yes' | 'no');
      }
      
      // Move to next question
      await this.nextQuestion();
    }
    
    // Submit questionnaire
    await this.submitQuestionnaire();
    
    // Get confirmation number
    const confirmationNumber = await this.getConfirmationNumber();
    
    // Take screenshot of completion
    await this.takeScreenshot('questionnaire-complete');
    
    return confirmationNumber;
  }

  /**
   * Get confirmation number after completion
   */
  async getConfirmationNumber(): Promise<string> {
    if (await this.isElementVisible(this.selectors.confirmationNumber, TIMEOUTS.medium)) {
      return await this.getElementText(this.selectors.confirmationNumber);
    }
    return '';
  }

  /**
   * Get current progress percentage
   */
  async getProgress(): Promise<number> {
    if (await this.isElementVisible(this.selectors.progressBar, TIMEOUTS.short)) {
      const progressText = await this.getElementText(this.selectors.progressBar);
      const progressMatch = progressText.match(/(\d+)%/);
      return progressMatch ? parseInt(progressMatch[1]) : 0;
    }
    return 0;
  }

  /**
   * Get current question number
   */
  async getCurrentQuestionNumber(): Promise<number> {
    if (await this.isElementVisible(this.selectors.questionCounter, TIMEOUTS.short)) {
      const counterText = await this.getElementText(this.selectors.questionCounter);
      const match = counterText.match(/Question (\d+)/);
      return match ? parseInt(match[1]) : 1;
    }
    return 1;
  }

  /**
   * Check if questionnaire is completed
   */
  async isCompleted(): Promise<boolean> {
    return await this.isElementVisible(this.selectors.completionMessage, TIMEOUTS.short);
  }

  /**
   * Check for validation errors
   */
  async hasValidationError(): Promise<boolean> {
    return await this.isElementVisible(this.selectors.validationMessage, TIMEOUTS.medium);
  }

  /**
   * Get validation error message
   */
  async getValidationErrorMessage(): Promise<string> {
    if (await this.hasValidationError()) {
      return await this.getElementText(this.selectors.validationMessage);
    }
    return '';
  }

  /**
   * Check if file upload is supported
   */
  async supportsFileUpload(): Promise<boolean> {
    return await this.isElementVisible(this.selectors.idUploadSection, TIMEOUTS.short);
  }

  /**
   * Check if camera capture is available
   */
  async supportsCameraCapture(): Promise<boolean> {
    return await this.isElementVisible(this.selectors.cameraCapture, TIMEOUTS.short);
  }

  /**
   * Get completion message
   */
  async getCompletionMessage(): Promise<string> {
    if (await this.isCompleted()) {
      return await this.getElementText(this.selectors.completionMessage);
    }
    return '';
  }

  /**
   * Wait for question to load
   */
  async waitForQuestionToLoad(): Promise<void> {
    await this.waitForElement(this.selectors.questionText, TIMEOUTS.medium);
    await this.wait(1000); // Additional wait for animations
  }

  /**
   * Skip question if possible
   */
  async skipQuestion(): Promise<void> {
    // Look for skip button if it exists
    const skipButton = 'button:has-text("Skip"), .skip-button';
    if (await this.isElementVisible(skipButton, TIMEOUTS.short)) {
      await this.clickElement(skipButton, 'Skip Button');
      await this.wait(2000);
    }
  }
}
