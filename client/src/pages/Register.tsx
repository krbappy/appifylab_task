import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import type { AxiosError } from 'axios';
import type { ApiErrorBody } from '@appify/shared';
import { useAuth } from '../auth/AuthProvider';

const schema = z
  .object({
    firstName: z.string().trim().min(1, 'First name is required'),
    lastName: z.string().trim().min(1, 'Last name is required'),
    email: z.string().min(1, 'Email is required').email('Enter a valid email'),
    password: z
      .string()
      .min(8, 'At least 8 characters')
      .refine((v) => /[A-Za-z]/.test(v) && /\d/.test(v), 'Use at least one letter and one number'),
    repeatPassword: z.string().min(1, 'Please repeat your password'),
  })
  .refine((d) => d.password === d.repeatPassword, {
    path: ['repeatPassword'],
    message: 'Passwords do not match',
  });

type RegisterValues = z.infer<typeof schema>;

export default function Register() {
  const { register: registerUser } = useAuth();
  const navigate = useNavigate();
  const [formError, setFormError] = useState('');

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RegisterValues>({ resolver: zodResolver(schema) });

  const onSubmit = async ({ firstName, lastName, email, password }: RegisterValues) => {
    setFormError('');
    try {
      await registerUser({ firstName, lastName, email, password });
      navigate('/feed', { replace: true });
    } catch (err) {
      const apiErr = (err as AxiosError<ApiErrorBody>)?.response?.data?.error;
      if (apiErr?.code === 'conflict') {
        setError('email', { message: 'Email already registered' });
      } else if (apiErr?.details?.length) {
        apiErr.details.forEach((d) => setError(d.field as keyof RegisterValues, { message: d.message }));
      } else {
        setFormError(apiErr?.message || 'Could not create your account. Please try again.');
      }
    }
  };

  return (
    <section className="_social_registration_wrapper _layout_main_wrapper">
      <div className="_shape_one">
        <img src="/assets/images/shape1.svg" alt="" className="_shape_img" />
        <img src="/assets/images/dark_shape.svg" alt="" className="_dark_shape" />
      </div>
      <div className="_shape_two">
        <img src="/assets/images/shape2.svg" alt="" className="_shape_img" />
        <img src="/assets/images/dark_shape1.svg" alt="" className="_dark_shape _dark_shape_opacity" />
      </div>
      <div className="_shape_three">
        <img src="/assets/images/shape3.svg" alt="" className="_shape_img" />
        <img src="/assets/images/dark_shape2.svg" alt="" className="_dark_shape _dark_shape_opacity" />
      </div>
      <div className="_social_registration_wrap">
        <div className="container">
          <div className="row align-items-center">
            <div className="col-xl-8 col-lg-8 col-md-12 col-sm-12">
              <div className="_social_registration_right">
                <div className="_social_registration_right_image">
                  <img src="/assets/images/registration.png" alt="Image" />
                </div>
                <div className="_social_registration_right_image_dark">
                  <img src="/assets/images/registration1.png" alt="Image" />
                </div>
              </div>
            </div>
            <div className="col-xl-4 col-lg-4 col-md-12 col-sm-12">
              <div className="_social_registration_content">
                <div className="_social_registration_right_logo _mar_b28">
                  <img src="/assets/images/logo.svg" alt="Image" className="_right_logo" />
                </div>
                <p className="_social_registration_content_para _mar_b8">Get Started Now</p>
                <h4 className="_social_registration_content_title _titl4 _mar_b50">Registration</h4>
                <button type="button" className="_social_registration_content_btn _mar_b40" disabled>
                  <img src="/assets/images/google.svg" alt="Image" className="_google_img" />{' '}
                  <span>Register with google</span>
                </button>
                <div className="_social_registration_content_bottom_txt _mar_b40">
                  <span>Or</span>
                </div>

                <form
                  className="_social_registration_form"
                  onSubmit={handleSubmit(onSubmit)}
                  noValidate
                >
                  {formError && <div className="_form_alert">{formError}</div>}
                  <div className="row">
                    {/* Added to satisfy the brief (the original design lacked these) */}
                    <div className="col-xl-12 col-lg-12 col-md-12 col-sm-12">
                      <div className="_social_registration_form_input _mar_b14">
                        <label className="_social_registration_label _mar_b8" htmlFor="firstName">
                          First Name
                        </label>
                        <input
                          id="firstName"
                          className="form-control _social_registration_input"
                          autoComplete="given-name"
                          {...register('firstName')}
                        />
                        {errors.firstName && (
                          <span className="_field_error">{errors.firstName.message}</span>
                        )}
                      </div>
                    </div>
                    <div className="col-xl-12 col-lg-12 col-md-12 col-sm-12">
                      <div className="_social_registration_form_input _mar_b14">
                        <label className="_social_registration_label _mar_b8" htmlFor="lastName">
                          Last Name
                        </label>
                        <input
                          id="lastName"
                          className="form-control _social_registration_input"
                          autoComplete="family-name"
                          {...register('lastName')}
                        />
                        {errors.lastName && (
                          <span className="_field_error">{errors.lastName.message}</span>
                        )}
                      </div>
                    </div>
                    <div className="col-xl-12 col-lg-12 col-md-12 col-sm-12">
                      <div className="_social_registration_form_input _mar_b14">
                        <label className="_social_registration_label _mar_b8" htmlFor="email">
                          Email
                        </label>
                        <input
                          id="email"
                          type="email"
                          className="form-control _social_registration_input"
                          autoComplete="email"
                          {...register('email')}
                        />
                        {errors.email && <span className="_field_error">{errors.email.message}</span>}
                      </div>
                    </div>
                    <div className="col-xl-12 col-lg-12 col-md-12 col-sm-12">
                      <div className="_social_registration_form_input _mar_b14">
                        <label className="_social_registration_label _mar_b8" htmlFor="password">
                          Password
                        </label>
                        <input
                          id="password"
                          type="password"
                          className="form-control _social_registration_input"
                          autoComplete="new-password"
                          {...register('password')}
                        />
                        {errors.password && (
                          <span className="_field_error">{errors.password.message}</span>
                        )}
                      </div>
                    </div>
                    <div className="col-xl-12 col-lg-12 col-md-12 col-sm-12">
                      <div className="_social_registration_form_input _mar_b14">
                        <label className="_social_registration_label _mar_b8" htmlFor="repeatPassword">
                          Repeat Password
                        </label>
                        <input
                          id="repeatPassword"
                          type="password"
                          className="form-control _social_registration_input"
                          autoComplete="new-password"
                          {...register('repeatPassword')}
                        />
                        {errors.repeatPassword && (
                          <span className="_field_error">{errors.repeatPassword.message}</span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="row">
                    <div className="col-lg-12 col-xl-12 col-md-12 col-sm-12">
                      <div className="form-check _social_registration_form_check">
                        <input
                          className="form-check-input _social_registration_form_check_input"
                          type="radio"
                          name="flexRadioDefault"
                          id="agreeTerms"
                          defaultChecked
                        />
                        <label
                          className="form-check-label _social_registration_form_check_label"
                          htmlFor="agreeTerms"
                        >
                          I agree to terms &amp; conditions
                        </label>
                      </div>
                    </div>
                  </div>
                  <div className="row">
                    <div className="col-lg-12 col-md-12 col-xl-12 col-sm-12">
                      <div className="_social_registration_form_btn _mar_t40 _mar_b60">
                        <button
                          type="submit"
                          className="_social_registration_form_btn_link _btn1"
                          disabled={isSubmitting}
                        >
                          {isSubmitting ? 'Creating account…' : 'Register now'}
                        </button>
                      </div>
                    </div>
                  </div>
                </form>

                <div className="row">
                  <div className="col-xl-12 col-lg-12 col-md-12 col-sm-12">
                    <div className="_social_registration_bottom_txt">
                      <p className="_social_registration_bottom_txt_para">
                        Already have an account? <Link to="/login">Login</Link>
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
